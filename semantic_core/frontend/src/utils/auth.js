export const getUserIdFromToken = (token) => {
  if (!token) return null;

  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((char) => (
          '%' + ('00' + char.charCodeAt(0).toString(16)).slice(-2)
        ))
        .join('')
    );

    const payload = JSON.parse(jsonPayload);
    return payload.user_id || null;
  } catch {
    return null;
  }
};

export const getStoredUserId = () => (
  getUserIdFromToken(localStorage.getItem('token'))
);
