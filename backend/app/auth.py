"""Verify Google ID tokens for every protected API request."""

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport import requests
from google.oauth2 import id_token

from app.config import get_settings

bearer = HTTPBearer(auto_error=False)


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    client_id = get_settings().google_client_id
    if not client_id:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured")
    if credentials is None:
        raise HTTPException(status_code=401, detail="Please sign in")
    try:
        claims = id_token.verify_oauth2_token(credentials.credentials, requests.Request(), client_id)
        if claims.get("iss") not in ("accounts.google.com", "https://accounts.google.com") or not claims.get("sub"):
            raise ValueError("Invalid Google identity")
        return claims["sub"]
    except ValueError:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again")
