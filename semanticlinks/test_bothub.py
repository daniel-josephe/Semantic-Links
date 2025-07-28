import requests

url = "https://bothub.chat/api/v2/chat"  # Попробуем эндпоинт для чата
headers = {
    "Authorization": "Bearer REMOVED_SECRET",
    "Content-Type": "application/json"
}
data = {
    "messages": [
        {"role": "user", "content": "Дай рекомендации по терминам: Алгоритм, Структура данных"}
    ]
}

response = requests.post(url, headers=headers, json=data)
print("Status code:", response.status_code)
print("Response:", response.text) 