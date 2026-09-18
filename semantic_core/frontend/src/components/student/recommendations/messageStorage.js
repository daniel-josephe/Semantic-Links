import { DEFAULT_ASSISTANT_MESSAGE } from './recommendationsUtils';

const getStorageKey = (userId) => `recommendations_messages_${userId}`;

const defaultMessages = () => [{ ...DEFAULT_ASSISTANT_MESSAGE }];

export const loadRecommendationMessages = (userId) => {
  if (!userId) return defaultMessages();

  const saved = localStorage.getItem(getStorageKey(userId));
  if (!saved) return defaultMessages();

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : defaultMessages();
  } catch {
    return defaultMessages();
  }
};

export const saveRecommendationMessages = (userId, messages) => {
  if (!userId) return;

  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(messages));
  } catch {
    // A full or unavailable localStorage should not break the assistant UI.
  }
};

export const clearRecommendationMessages = (userId) => {
  if (!userId) return;
  localStorage.removeItem(getStorageKey(userId));
};

export const createDefaultMessages = () => defaultMessages();
