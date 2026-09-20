"""Reject credentials known to have been published in this repository."""
from hashlib import sha256

from django.core.exceptions import ImproperlyConfigured


COMPROMISED_KEY_DIGESTS = frozenset({
    '9509ed9adf93897238b76963d519bff9e2aa2ca5147916e96ab4e5e5d551def6',
})


def validate_secret_key(value):
    if not value or value == 'replace-with-a-long-random-secret':
        raise ImproperlyConfigured('Configure a new random SECRET_KEY in the environment.')
    if sha256(value.encode()).hexdigest() in COMPROMISED_KEY_DIGESTS:
        raise ImproperlyConfigured(
            'SECRET_KEY was published in Git history. Rotate it before starting the service.'
        )
    return value
