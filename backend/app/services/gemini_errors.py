"""Translate Gemini quota errors into safe, actionable messages."""

import re


class GeminiQuotaError(Exception):
    pass


def quota_message(error: Exception) -> str | None:
    """Identify quota errors, including errors wrapped by API clients."""
    parts = []
    seen = set()
    current = error
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        parts.append(f"{type(current).__name__} {current}")
        current = current.__cause__ or current.__context__
    details = ' '.join(parts).lower()
    compact = re.sub(r'[^a-z0-9]+', '', details)
    if not any(marker in compact for marker in ('resourceexhausted', 'quotaexceeded', 'ratelimitexceeded', 'toomanyrequests')) and not re.search(r'\b429\b', details):
        return None

    limits = []
    if any(term in compact for term in ('requestsperminute', 'requestperminute', 'rpm')):
        limits.append('requests per minute (RPM)')
    if any(term in compact for term in ('requestsperday', 'requestperday', 'rpd')):
        limits.append('requests per day (RPD)')
    if any(term in compact for term in ('tokensperminute', 'tokenperminute', 'inputtokensperminute', 'tpm')):
        limits.append('tokens per minute (TPM)')
    if any(term in compact for term in ('tokensperday', 'tokenperday', 'tpd')):
        limits.append('tokens per day')
    if any(term in compact for term in ('billing', 'creditbalance', 'insufficientcredits', 'insufficientbalance')):
        limits.append('billing or available credit')

    reason = ', '.join(limits) if limits else 'a rate or usage quota'
    return f"Gemini could not complete the request because it reached {reason}. Try again later, or check your Gemini API quota and billing settings."


def raise_if_quota_error(error: Exception) -> None:
    message = quota_message(error)
    if message:
        raise GeminiQuotaError(message) from error
