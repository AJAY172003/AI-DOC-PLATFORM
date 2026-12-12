import os
import unittest

from cryptography.fernet import Fernet
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ.setdefault('DATABASE_URL', 'postgresql://test:test@localhost/test')
os.environ['GEMINI_KEYS_ENCRYPTION_KEY'] = Fernet.generate_key().decode()

from app.config import get_settings
from app.models.db import GeminiApiKey, GeminiKeyRequest
from app.services.gemini_errors import GeminiQuotaError
from app.services.user_gemini_keys import active_key, cipher, run_with_key_fallback


class PersonalKeyTests(unittest.TestCase):
    def setUp(self):
        get_settings.cache_clear()
        self.engine = create_engine('sqlite:///:memory:')
        GeminiApiKey.__table__.create(self.engine)
        GeminiKeyRequest.__table__.create(self.engine)
        self.db = sessionmaker(bind=self.engine)()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def add_key(self, owner, value, selected=False):
        key = GeminiApiKey(owner_id=owner, label='Test', encrypted_key=cipher().encrypt(value.encode()).decode(), last_four=value[-4:], selected=selected)
        self.db.add(key)
        self.db.commit()
        return key

    def test_encrypted_and_shared_fallback_is_account_scoped(self):
        own = self.add_key('alice', 'alice-secret')
        self.add_key('bob', 'bob-secret')
        self.assertNotIn('alice-secret', own.encrypted_key)
        seen = []
        def request():
            seen.append(active_key.get())
            if active_key.get() is None:
                raise GeminiQuotaError('Shared quota exhausted')
            return 'ok'
        self.assertEqual(run_with_key_fallback(self.db, 'alice', 'chat', request), 'ok')
        self.assertEqual(seen, [None, 'alice-secret'])
        self.assertIsNone(active_key.get())
        self.assertEqual(self.db.query(GeminiKeyRequest).count(), 1)

    def test_selected_key_first_and_try_next_on_quota(self):
        self.add_key('alice', 'first-secret', selected=True)
        self.add_key('alice', 'second-secret')
        seen = []
        def request():
            seen.append(active_key.get())
            if active_key.get() == 'first-secret':
                raise GeminiQuotaError('Quota exhausted')
            return 'ok'
        self.assertEqual(run_with_key_fallback(self.db, 'alice', 'agent', request), 'ok')
        self.assertEqual(seen, ['first-secret', 'second-secret'])
        self.assertEqual(self.db.query(GeminiKeyRequest).count(), 2)

    def test_non_quota_errors_do_not_switch_keys(self):
        self.add_key('alice', 'alice-secret')
        def request():
            raise ValueError('other failure')
        with self.assertRaises(ValueError):
            run_with_key_fallback(self.db, 'alice', 'chat', request)
        self.assertEqual(self.db.query(GeminiKeyRequest).count(), 0)
        self.assertIsNone(active_key.get())


if __name__ == '__main__':
    unittest.main()
