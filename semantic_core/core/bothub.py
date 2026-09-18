import requests
from django.conf import settings
from typing import List, Dict
import json


class BotHub:
    def __init__(self):
        self.api_key = getattr(settings, "BOTHUB_API_KEY", "")
        self.api_url = getattr(settings, "BOTHUB_API_URL", "")

    def _is_available(self) -> bool:
        return bool(self.api_key and self.api_url)

    def get_completion(self, sentence: str) -> List[str]:
        """Process a sentence and return terms from BotHub."""
        if not self._is_available():
            return []

        try:
            prompt = (
                "В предложении могут встречаться неполные или обрезанные термины. "
                "Определи полные термины и верни их через запятую без пояснений. "
                f"Предложение: {sentence}"
            )
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "gpt-4",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7,
                    "max_tokens": 300,
                },
            )
            response.raise_for_status()
            data = response.json()
            content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            return [term.strip() for term in content.split(",") if term.strip()]
        except Exception:
            return []

    def process_query(self, query: str) -> List[Dict]:
        """Process AI query."""
        if not self._is_available():
            return []

        try:
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "gpt-4",
                    "messages": [{"role": "user", "content": query}],
                    "temperature": 0.7,
                    "max_tokens": 150,
                },
            )
            response.raise_for_status()
            return response.json()
        except Exception:
            return []

    def get_recommendations(self, terms: List[str]) -> List[Dict]:
        """Get recommendations based on terms."""
        if not self._is_available():
            return []

        try:
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "gpt-4",
                    "messages": [{"role": "user", "content": f"Рекомендации для терминов {', '.join(terms)}"}],
                    "temperature": 0.7,
                    "max_tokens": 150,
                },
            )
            response.raise_for_status()
            return response.json()
        except Exception:
            return []
