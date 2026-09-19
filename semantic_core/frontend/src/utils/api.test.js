import { API_BASE, apiUrl } from './api';

describe('api helpers', () => {
  test('uses the local Django API by default', () => {
    expect(API_BASE).toBe('http://127.0.0.1:8000/api');
  });

  test('builds API URLs without duplicating slashes', () => {
    expect(apiUrl()).toBe(API_BASE);
    expect(apiUrl('terms/')).toBe(`${API_BASE}/terms/`);
    expect(apiUrl('/terms/')).toBe(`${API_BASE}/terms/`);
  });
});
