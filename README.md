# SemanticLinks

SemanticLinks — full-stack образовательная платформа для создания, изучения и управления семантическими связями между терминами.

Проект состоит из React-интерфейса и Django REST API. Поддерживаются JWT-аутентификация, роли студентов и преподавателей, управление учебными терминами и опциональная интеграция с BotHub.

Главная страница:

<img width="1812" height="971" alt="semantic" src="https://github.com/user-attachments/assets/e621db42-5378-4634-b2db-47d80703d956" />

База данных:

<img width="1720" height="918" alt="image" src="https://github.com/user-attachments/assets/2e504795-ba06-40ad-accd-2c83c95dd2cb" />

Моделирование системы (функции студента):

<img width="786" height="1125" alt="image" src="https://github.com/user-attachments/assets/d0a61b8e-2481-4080-83e4-3e244d3421d8" />


Граф (интерфейс студента):

<img width="1725" height="601" alt="image" src="https://github.com/user-attachments/assets/54d9e87e-1d11-4510-9d7e-be64ad2694e9" />

Личный кабинет студента:

<img width="934" height="913" alt="image" src="https://github.com/user-attachments/assets/956fe040-a9fb-443c-bba1-8b1118fc9769" />

Cохраненные термины:

<img width="1312" height="885" alt="image" src="https://github.com/user-attachments/assets/04f4ea93-1586-4084-9b4d-160d7e1927e9" />

Моделирование системы (функции преподавателя):

<img width="555" height="1125" alt="image" src="https://github.com/user-attachments/assets/4673dafa-8b44-495a-abc8-e33958fec43a" />

Личный кабинет преподавателя:

<img width="908" height="914" alt="image" src="https://github.com/user-attachments/assets/252cce6e-0017-4385-8fcd-3e5fc17f3bf7" />

Создание терминов:

<img width="868" height="649" alt="image" src="https://github.com/user-attachments/assets/8497b6f5-3832-476b-9201-f5508235376b" />





## Возможности

- Интерактивный граф терминов и семантических связей.
- Поиск терминов.
- Фильтрация по дисциплине, курсу и специальности.
- Создание, редактирование и удаление терминов.
- Создание семантических связей между терминами.
- Поддержка дисциплин, курсов и специальностей.
- Регистрация и вход пользователей.
- JWT access- и refresh-токены.
- Роли студента и преподавателя.
- Проверка подтверждения преподавателя.
- Проверка прав доступа и принадлежности данных на сервере.
- Сохранение терминов пользователем.
- Отметка просмотренных терминов.
- Профиль пользователя и профильная фотография.
- Рекомендации и обработка предложений через BotHub.
- Извлечение терминов из текста с помощью BotHub.
- Чат с AI-ассистентом через BotHub.

AI-функции являются необязательными. Основные функции приложения работают без ключа BotHub.

## Технологии

| Область | Технологии |
|---|---|
| Frontend | React 18, React Router |
| UI | Ant Design, Styled Components |
| Граф | vis-network, vis-data |
| Backend | Python, Django 5.2, Django REST Framework |
| Аутентификация | djangorestframework-simplejwt |
| База данных | PostgreSQL |
| Работа с изображениями | Pillow |
| AI-интеграция | BotHub API |
| Production-сервер | Gunicorn |
| Static-файлы | WhiteNoise |
| Деплой | Render |

## Архитектура

Frontend запускается отдельно и обращается к Django API через HTTP-запросы.

React Frontend
localhost:3000
      |
      | HTTP / REST API
      v
Django REST API
127.0.0.1:8000
      |
      +---------------- PostgreSQL
      |
      +---------------- BotHub API
                         optional

Django не содержит отдельную главную страницу по адресу `/`. Поэтому адрес:

```text
http://127.0.0.1:8000/

возвращает стандартную ошибку Django 404.

API доступен по адресу:

http://127.0.0.1:8000/api/

Пользовательский интерфейс запускается через React:

http://localhost:3000/

## Структура проекта

SemanticLinks_/
├── .env.example
├── .gitignore
├── ENV_SETUP.md
├── README.md
├── SECURITY.md
├── render.yaml
└── semantic_core/
    ├── manage.py
    ├── requirements.txt
    ├── db.sqlite3
    ├── build.sh
    ├── semantic_core/
    │   ├── settings.py
    │   ├── urls.py
    │   ├── wsgi.py
    │   └── asgi.py
    ├── core/
    │   ├── models.py
    │   ├── serializers.py
    │   ├── permissions.py
    │   ├── views.py
    │   ├── urls.py
    │   ├── bothub.py
    │   └── tests.py
    └── frontend/
        ├── package.json
        ├── public/
        └── src/

## Требования

Для запуска проекта необходимы:

- Python 3.10 или новее.
- Node.js и npm.
- PostgreSQL.
- BotHub API key только для AI-функций.

## Настройка окружения

Создайте .env в корне проекта на основе .env.example:

Copy-Item .env.example .env

В .env необходимо указать:

SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000

DB_NAME=SemanticLinks
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432

Для production можно использовать переменную:

DATABASE_URL=postgresql://user:password@host:port/database

Для работы AI-функций дополнительно укажите:

BOTHUB_API_KEY=your-bothub-api-key
BOTHUB_API_URL=https://bothub.chat/api/v2/openai/v1/chat/completions

Файл .env не должен добавляться в Git.

## Запуск backend

Перейдите в папку Django-проекта:

cd semantic_core

Создайте виртуальное окружение:

python -m venv venv

Активируйте его:

.\venv\Scripts\Activate.ps1

Установите зависимости:

pip install -r requirements.txt

Примените миграции:

python manage.py migrate

Запустите Django:

python manage.py runserver 127.0.0.1:8000

Backend API:

http://127.0.0.1:8000/api/

В этом проекте также уже существует виртуальное окружение, поэтому backend можно запустить напрямую:

.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000

## Запуск frontend

Откройте второй терминал:

cd semantic_core/frontend

Установите зависимости:

npm install

Запустите React:

npm start

Frontend будет доступен по адресу:

http://localhost:3000/

Для работы приложения должны быть запущены оба сервера:

- Django backend: 127.0.0.1:8000
- React frontend: localhost:3000

## API-маршруты

Все API-маршруты начинаются с /api/.

| Endpoint | Назначение |
|---|---|
| /api/register/ | Регистрация пользователя |
| /api/login/ | Авторизация и получение JWT-токенов |
| /api/users/me/ | Получение и изменение текущего пользователя |
| /api/disciplines/ | Управление дисциплинами |
| /api/courses/ | Управление курсами |
| /api/specialties/ | Управление специальностями |
| /api/terms/ | Управление терминами |
| /api/terms/query/ | Поиск терминов |
| /api/terms/<id>/connections/ | Получение связей термина |
| /api/terms/<id>/mark_viewed/ | Отметить термин как просмотренный |
| /api/links/ | Управление семантическими связями |
| /api/saved-terms/ | Управление сохранёнными терминами |
| /api/recommendations/ | Получение рекомендаций |
| /api/process-sentence/ | Обработка предложения |
| /api/bothub/parse_terms/ | Извлечение терминов через BotHub |
| /api/bothub/chat/ | AI-чат через BotHub |

Большинство API-маршрутов требуют JWT-токен:

Authorization: Bearer <access_token>

## Модели данных

Основные модели проекта:

- Discipline — дисциплина.
- Course — курс.
- Specialty — специальность.
- Term — учебный термин.
- SemanticLink — семантическая связь между терминами.
- SavedTerm — сохранённый пользователем термин.
- ViewedTerm — просмотренный пользователем термин.
- Profile — профиль пользователя и его роль.
- NeuralNetworkLog — журнал обращений к AI-сервису.

## Безопасность

- SECRET_KEY загружается из переменных окружения.
- Скомпрометированный ключ не допускается при запуске приложения.
- JWT-токены подписываются текущим SECRET_KEY.
- Проверка прав выполняется на сервере.
- Доступ преподавателей зависит от статуса подтверждения.
- Проверяется принадлежность управляемых объектов пользователю.
- API-ключ BotHub не передаётся во frontend.
- .env не должен попадать в репозиторий.
- Секреты необходимо менять отдельно в каждой среде: локальной, тестовой и production.

Подробные инструкции находятся в SECURITY.md (SECURITY.md).

## Тестирование

### Backend

cd semantic_core
python manage.py test

### Frontend

cd semantic_core/frontend
npm test

### Production-сборка frontend

cd semantic_core/frontend
npm run build

## Деплой

Для деплоя используются:

- render.yaml
- build.sh
- Gunicorn
- WhiteNoise
- PostgreSQL через DATABASE_URL

В production необходимо настроить:

SECRET_KEY
DATABASE_URL
ALLOWED_HOSTS
CORS_ALLOWED_ORIGINS
CSRF_TRUSTED_ORIGINS

BOTHUB_API_KEY требуется только для AI-возможностей.

## Автор

Daniil

Full-Stack Developer

GitHub: @daniel-josephe

———
