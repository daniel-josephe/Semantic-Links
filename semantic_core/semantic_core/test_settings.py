"""Isolated local tests: no external database, credentials, or AI requests."""
import os
import secrets

os.environ.setdefault('SECRET_KEY', secrets.token_urlsafe(64))

from .settings import *  # noqa: F403, E402

DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': ':memory:'}}
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
ALLOWED_HOSTS = ['testserver', 'localhost', '127.0.0.1']
BOTHUB_API_KEY = ''
