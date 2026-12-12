from datetime import datetime, timedelta, timezone
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth import current_user
from app.models.db import GeminiApiKey, GeminiKeyRequest, get_db
from app.services.user_gemini_keys import cipher

router = APIRouter(prefix='/gemini-keys', tags=['gemini-keys'])


class KeyCreate(BaseModel):
    label: str = Field(min_length=1, max_length=100)
    api_key: str = Field(min_length=5, max_length=512)


def owned(db: Session, user: str, key_id: UUID) -> GeminiApiKey:
    key = db.query(GeminiApiKey).filter_by(id=key_id, owner_id=user).first()
    if not key:
        raise HTTPException(status_code=404, detail='Key not found')
    return key


@router.get('/')
def list_keys(db: Session = Depends(get_db), user: str = Depends(current_user)):
    now = datetime.now(timezone.utc)
    pacific = now.astimezone(ZoneInfo('America/Los_Angeles'))
    midnight = pacific.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc).replace(tzinfo=None)
    minute = (now - timedelta(minutes=1)).replace(tzinfo=None)
    keys = db.query(GeminiApiKey).filter_by(owner_id=user).order_by(GeminiApiKey.created_at).all()
    rows = db.query(GeminiKeyRequest.key_id, func.count(GeminiKeyRequest.id)).filter(
        GeminiKeyRequest.owner_id == user, GeminiKeyRequest.created_at >= midnight,
    ).group_by(GeminiKeyRequest.key_id).all()
    recent = db.query(GeminiKeyRequest.key_id, func.count(GeminiKeyRequest.id)).filter(
        GeminiKeyRequest.owner_id == user, GeminiKeyRequest.created_at >= minute,
    ).group_by(GeminiKeyRequest.key_id).all()
    daily, minute_counts = dict(rows), dict(recent)
    return [{'id': str(k.id), 'label': k.label, 'last_four': k.last_four, 'selected': k.selected,
             'requests_today': daily.get(k.id, 0), 'requests_last_minute': minute_counts.get(k.id, 0)} for k in keys]


@router.post('/', status_code=201)
def add_key(data: KeyCreate, db: Session = Depends(get_db), user: str = Depends(current_user)):
    label, key = data.label.strip(), data.api_key.strip()
    if not label or len(key) < 5:
        raise HTTPException(status_code=400, detail='Enter a label and Gemini API key.')
    db.add(GeminiApiKey(owner_id=user, label=label, encrypted_key=cipher().encrypt(key.encode()).decode(), last_four=key[-4:]))
    db.commit()
    return {'message': 'Key saved'}


@router.post('/{key_id}/select')
def select_key(key_id: UUID, db: Session = Depends(get_db), user: str = Depends(current_user)):
    key = owned(db, user, key_id)
    # Flush the deselection before selecting another key (unique index).
    db.query(GeminiApiKey).filter_by(owner_id=user, selected=True).update({'selected': False})
    db.flush()
    key.selected = True
    db.commit()
    return {'message': 'Key selected'}


@router.delete('/{key_id}', status_code=204)
def delete_key(key_id: UUID, db: Session = Depends(get_db), user: str = Depends(current_user)):
    db.delete(owned(db, user, key_id))
    db.commit()


@router.post('/use-shared')
def select_default(db: Session = Depends(get_db), user: str = Depends(current_user)):
    db.query(GeminiApiKey).filter_by(owner_id=user, selected=True).update({'selected': False})
    db.commit()
    return {'message': 'Shared key selected'}
