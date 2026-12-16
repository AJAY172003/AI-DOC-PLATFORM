"""Gemini LLM wrapper — handles chat completions and structured outputs."""

import google.generativeai as genai
from fastapi import HTTPException
from google.api_core.exceptions import DeadlineExceeded, ServiceUnavailable
from sqlalchemy.orm import Session

from app.config import get_settings
from app.services.gemini_errors import raise_if_quota_error
from app.services.user_gemini_keys import active_key
from app.services.gemini_rest import call_gemini
from app.utils.logging import track_llm_call

settings = get_settings()
genai.configure(api_key=settings.gemini_api_key)


def get_gemini_model(model_name: str | None = None):
    """Get a Gemini GenerativeModel instance."""
    return genai.GenerativeModel(model_name or settings.gemini_model)


def generate_response(
    prompt: str,
    system_instruction: str | None = None,
    db: Session | None = None,
    operation: str = "chat",
    owner_id: str | None = None,
) -> dict:
    """
    Generate a response from Gemini.
    Returns dict with 'text', 'input_tokens', 'output_tokens', 'latency_ms'.
    """
    model = genai.GenerativeModel(
        model_name=settings.gemini_model,
        system_instruction=system_instruction,
    )

    with track_llm_call(operation=operation, model=settings.gemini_model) as log:
        key = active_key.get()
        if key:
            payload = {'contents': [{'role': 'user', 'parts': [{'text': prompt}]}]}
            if system_instruction:
                payload['system_instruction'] = {'parts': [{'text': system_instruction}]}
            response = call_gemini(key, settings.gemini_model, 'generateContent', payload)
            candidates = response.get('candidates', [])
            parts = candidates[0].get('content', {}).get('parts', []) if candidates else []
            answer = ''.join(part.get('text', '') for part in parts)
            if not answer:
                raise ValueError('Gemini returned no answer')
            usage = response.get('usageMetadata', {})
            log.input_tokens = usage.get('promptTokenCount', 0)
            log.output_tokens = usage.get('candidatesTokenCount', 0)
            log.total_tokens = usage.get('totalTokenCount', 0)
        else:
            answer = None
        if key is None:
            try:
                response = model.generate_content(
                    prompt,
                    request_options={"retry": None, "timeout": 90},
                )
            except DeadlineExceeded:
                raise HTTPException(
                    status_code=504,
                    detail="Gemini timed out while generating a response. Please try again.",
                )
            except ServiceUnavailable:
                raise HTTPException(
                    status_code=503,
                    detail="Gemini is currently experiencing high demand. Please try again shortly.",
                )
            except Exception as error:
                raise_if_quota_error(error)
                raise
            usage = response.usage_metadata
            log.input_tokens = usage.prompt_token_count or 0
            log.output_tokens = usage.candidates_token_count or 0
            log.total_tokens = usage.total_token_count or 0
            answer = response.text

    # Save metrics if db session provided
    if db:
        log.save(db, owner_id)

    return {
        "text": answer,
        "input_tokens": log.input_tokens,
        "output_tokens": log.output_tokens,
        "total_tokens": log.total_tokens,
        "latency_ms": log.latency_ms,
    }
