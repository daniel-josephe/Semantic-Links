import { getStoredUserId, getUserIdFromToken } from './auth';

const createToken = (payload) => {
  const encodedPayload = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `header.${encodedPayload}.signature`;
};

describe('auth helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('reads user_id from a JWT payload', () => {
    expect(getUserIdFromToken(createToken({ user_id: 42 }))).toBe(42);
  });

  test('returns null for missing or malformed tokens', () => {
    expect(getUserIdFromToken(null)).toBeNull();
    expect(getUserIdFromToken('invalid-token')).toBeNull();
  });

  test('reads the current user id from localStorage', () => {
    localStorage.setItem('token', createToken({ user_id: 7 }));
    expect(getStoredUserId()).toBe(7);
  });
});
