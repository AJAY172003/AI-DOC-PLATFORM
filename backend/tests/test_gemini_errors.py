import unittest

from app.services.gemini_errors import GeminiQuotaError, quota_message, raise_if_quota_error


class GeminiQuotaTests(unittest.TestCase):
    def test_identifies_reported_limits(self):
        message = quota_message(Exception('429 Resource exhausted: GenerateRequestsPerMinutePerProjectPerModel, GenerateContentInputTokensPerMinutePerModel'))
        self.assertIn('requests per minute (RPM)', message)
        self.assertIn('tokens per minute (TPM)', message)
        self.assertNotIn('requests per day', message)

    def test_daily_quota(self):
        message = quota_message(Exception('429 quota exceeded: GenerateRequestsPerDayPerProjectPerModel'))
        self.assertIn('requests per day (RPD)', message)

    def test_unknown_quota_does_not_guess(self):
        message = quota_message(Exception('429 Resource exhausted'))
        self.assertIn('rate or usage quota', message)
        self.assertNotIn('RPM', message)

    def test_wrapped_exception(self):
        try:
            try:
                raise Exception('429 RequestsPerDayPerProject')
            except Exception as error:
                raise RuntimeError('request failed') from error
        except RuntimeError as error:
            with self.assertRaisesRegex(GeminiQuotaError, 'RPD'):
                raise_if_quota_error(error)

    def test_unrelated_error_is_not_quota(self):
        self.assertIsNone(quota_message(Exception('Gemini service unavailable')))


if __name__ == '__main__':
    unittest.main()
