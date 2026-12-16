"""Gemini LLM wrapper — handles chat completions and structured outputs."""

import logging

import google.generativeai as genai
from fastapi import HTTPException
from google.api_core.exceptions import (
    DeadlineExceeded,
    NotFound,
    ResourceExhausted,
    ServiceUnavailable,
)
from sqlalchemy.orm import Session

from app.config import get_settings
from app.services.gemini_errors import GeminiQuotaError, raise_if_quota_error
from app.services.gemini_rest import call_gemini
from app.services.user_gemini_keys import active_key
from app.utils.logging import track_llm_call

settings = get_settings()
genai.configure(api_key=settings.gemini_api_key)
logger = logging.getLogger(__name__)

# Ordered fallback models used automatically if the primary model fails
FALLBACK_MODELS = [
    "gemini-3-flash-preview",
    "gemini-2.0-flash",
    "gemini-2.5-flash-lite",
]


def _candidate_models() -> list[str]:
    """Return ordered unique models starting with the configured model."""
    models = [settings.gemini_model] if settings.gemini_model else []
    for model_name in FALLBACK_MODELS:
        if model_name not in models:
            models.append(model_name)
    return models


def get_gemini_model(model_name: str | None = None):
    """Get a Gemini GenerativeModel instance."""
    return genai.GenerativeModel(model_name or settings.gemini_model)


def _call_once(
    model_name: str,
    prompt: str,
    system_instruction: str | None,
    key: str | None,
) -> tuple[str, int, int, int]:
    """Invoke a single Gemini model via REST (user key) or SDK (server key)."""
    if key:
        payload = {"contents": [{"role": "user", "parts": [{"text": prompt}]}]}
        if system_instruction:
            payload["system_instruction"] = {"parts": [{"text": system_instruction}]}
        response = call_gemini(key, model_name, "generateContent", payload)
        candidates = response.get("candidates", [])
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        answer = "".join(part.get("text", "") for part in parts)
        if not answer:
            raise ValueError("Gemini returned no answer")
        usage = response.get("usageMetadata", {})
        return (
            answer,
            usage.get("promptTokenCount", 0),
            usage.get("candidatesTokenCount", 0),
            usage.get("totalTokenCount", 0),
        )

    model = genai.GenerativeModel(
        model_name=model_name,
        system_instruction=system_instruction,
    )
    response = model.generate_content(
        prompt,
        request_options={"retry": None, "timeout": 90},
    )
    usage = response.usage_metadata
    return (
        response.text,
        usage.prompt_token_count or 0,
        usage.candidates_token_count or 0,
        usage.total_token_count or 0,
    )


def generate_response(
    prompt: str,
    system_instruction: str | None = None,
    db: Session | None = None,
    operation: str = "chat",
    owner_id: str | None = None,
) -> dict:
    """
    Generate a response from Gemini, automatically falling back across
    FALLBACK_MODELS if the active model hits high demand, timeouts, or quotas.
    """
    key = active_key.get()
    last_error: Exception | None = None

    with track_llm_call(operation=operation, model=settings.gemini_model) as log:
        for model_name in _candidate_models():
            try:
                answer, in_tok, out_tok, total_tok = _call_once(
                    model_name, prompt, system_instruction, key
                )
                log.model = model_name
                log.input_tokens = in_tok
                log.output_tokens = out_tok
                log.total_tokens = total_tok
                last_error = None
                break
            except (
                DeadlineExceeded,
                ServiceUnavailable,
                ResourceExhausted,
                NotFound,
                GeminiQuotaError,
                HTTPException,
            ) as error:
                logger.warning("Model %s failed (%s), trying fallback", model_name, type(error).__name__)
                last_error = error
            except Exception as error:
                try:
                    raise_if_quota_error(error)
                except GeminiQuotaError as quota_err:
                    logger.warning("Model %s hit quota, trying fallback", model_name)
                    last_error = quota_err
                    continue
                raise

        if last_error is not None:
            if isinstance(last_error, DeadlineExceeded):
                raise HTTPException(
                    status_code=504,
                    detail="Gemini timed out while generating a response. Please try again.",
                )
            if isinstance(last_error, ServiceUnavailable):
                raise HTTPException(
                    status_code=503,
                    detail="Gemini is currently experiencing high demand. Please try again shortly.",
                )
            raise_if_quota_error(last_error)
            raise last_error

    if db:
        log.save(db, owner_id)

    return {
        "text": answer,
        "input_tokens": log.input_tokens,
        "output_tokens": log.output_tokens,
        "total_tokens": log.total_tokens,
        "latency_ms": log.latency_ms,
    }
