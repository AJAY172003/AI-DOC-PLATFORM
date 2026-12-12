"""Account-scoped Gemini credentials for an individual synchronous request."""

from contextvars import ContextVar
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.db import GeminiApiKey, GeminiKeyRequest
from app.services.gemini_errors import GeminiQuotaError

active_key: ContextVar[str | None] = ContextVar('active_gemini_key', default=None)


def cipher() -> Fernet:
    secret = get_settings().gemini_keys_encryption_key
    if not secret:
        raise HTTPException(status_code=503, detail='Gemini key storage is not configured on the server.')
    try:
        return Fernet(secret.encode())
    except (ValueError, TypeError):
        raise HTTPException(status_code=503, detail='Gemini key storage is not configured correctly.')


def decrypt_key(key: GeminiApiKey) -> str:
    try:
        return cipher().decrypt(key.encrypted_key.encode()).decode()
    except (InvalidToken, UnicodeError):
        raise HTTPException(status_code=503, detail='The saved Gemini key could not be decrypted. Check the server encryption key.')


def run_with_key_fallback(db: Session, owner: str, operation: str, callback):
    keys = db.query(GeminiApiKey).filter_by(owner_id=owner).order_by(GeminiApiKey.selected.desc(), GeminiApiKey.created_at).all()
    # A selected personal key is an explicit override. Otherwise try shared first.
    candidates = keys if keys and keys[0].selected else [None, *keys]
    last_error = None
    for key in candidates:
        secret = decrypt_key(key) if key else None
        if key:
            db.add(GeminiKeyRequest(owner_id=owner, key_id=key.id, operation=operation))
            db.commit()
        token = active_key.set(secret)
        try:
            return callback()
        except GeminiQuotaError as error:
            last_error = error
        finally:
            active_key.reset(token)
    raise GeminiQuotaError(f'{last_error} Add or select another Gemini API key in Settings. Keys from the same Google project share quota.') from last_error
