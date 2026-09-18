from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings

from .bothub import BotHub


@override_settings(
    BOTHUB_API_KEY="test-api-key",
    BOTHUB_API_URL="https://example.test/chat/completions",
)
class BotHubTests(SimpleTestCase):
    @patch("core.bothub.requests.post")
    def test_get_completion_parses_terms(self, mock_post):
        response = Mock()
        response.raise_for_status.return_value = None
        response.json.return_value = {
            "choices": [
                {
                    "message": {
                        "content": "Алгоритм, Структура данных"
                    }
                }
            ]
        }
        mock_post.return_value = response

        terms = BotHub().get_completion("Расскажи про алгоритмы")

        self.assertEqual(terms, ["Алгоритм", "Структура данных"])
        mock_post.assert_called_once()

    @patch("core.bothub.requests.post")
    def test_process_query_returns_provider_payload(self, mock_post):
        payload = {
            "choices": [
                {
                    "message": {
                        "content": "Краткий ответ"
                    }
                }
            ]
        }
        response = Mock()
        response.raise_for_status.return_value = None
        response.json.return_value = payload
        mock_post.return_value = response

        result = BotHub().process_query("Что такое алгоритм?")

        self.assertEqual(result, payload)
        mock_post.assert_called_once()
