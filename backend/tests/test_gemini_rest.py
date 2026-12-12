import unittest
from unittest.mock import Mock, patch

from fastapi import HTTPException
from app.services.gemini_errors import GeminiQuotaError
from app.services.gemini_rest import call_gemini


class GeminiRestTests(unittest.TestCase):
    @patch('app.services.gemini_rest.requests.post')
    def test_uses_key_in_header_and_not_url(self, post):
        post.return_value = Mock(ok=True, json=lambda: {'result': 'ok'})
        result = call_gemini('personal-secret', 'example', 'generateContent', {'contents': []})
        self.assertEqual(result, {'result': 'ok'})
        self.assertNotIn('personal-secret', post.call_args.args[0])
        self.assertEqual(post.call_args.kwargs['headers']['x-goog-api-key'], 'personal-secret')

    @patch('app.services.gemini_rest.requests.post')
    def test_quota_error_reports_limit_without_raw_details(self, post):
        post.return_value = Mock(ok=False, status_code=429, text='RequestsPerDay personal-secret')
        with self.assertRaises(GeminiQuotaError) as caught:
            call_gemini('personal-secret', 'example', 'generateContent', {})
        self.assertIn('RPD', str(caught.exception))
        self.assertNotIn('personal-secret', str(caught.exception))

    @patch('app.services.gemini_rest.requests.post')
    def test_invalid_key_response_is_sanitized(self, post):
        post.return_value = Mock(ok=False, status_code=403, text='personal-secret')
        with self.assertRaises(HTTPException) as caught:
            call_gemini('personal-secret', 'example', 'generateContent', {})
        self.assertNotIn('personal-secret', caught.exception.detail)
