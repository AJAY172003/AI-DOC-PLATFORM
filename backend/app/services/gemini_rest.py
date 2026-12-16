"""Isolated per-request Gemini client; never changes global SDK credentials."""

import requests
from fastapi import HTTPException
from app.services.gemini_errors import raise_if_quota_error


def call_gemini(api_key: str, model: str, method: str, payload: dict) -> dict:
    try:
        response = requests.post(
            f'https://generativelanguage.googleapis.com/v1beta/models/{model}:{method}',
            headers={'x-goog-api-key': api_key, 'Content-Type': 'application/json'},
            json=payload, timeout=(10, 90),
        )
    except requests.exceptions.Timeout:
        raise HTTPException(status_code=504, detail='Gemini timed out while generating a response. Please try again.')
    except requests.exceptions.RequestException:
        raise HTTPException(status_code=502, detail='Could not reach Gemini. Please try again.')
    if not response.ok:
        if response.status_code == 429:
            # The provider details are used only to classify the limit, never returned raw.
            raise_if_quota_error(Exception(f'429 {response.text}'))
        if response.status_code in (400, 401, 403):
            raise HTTPException(status_code=400, detail='Gemini rejected this request. Check the selected API key and its access to the model.')
        raise HTTPException(status_code=502, detail='Gemini could not process the request. Please try again.')
    return response.json()
