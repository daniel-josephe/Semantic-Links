# SemanticLinks

Система управления семантическими связями между терминами для образовательных учреждений.

## Описание проекта

SemanticLinks - это веб-приложение, которое позволяет создавать, управлять и визуализировать семантические связи между терминами в образовательном контексте. Система поддерживает различные типы пользователей (студенты и преподаватели) и предоставляет интуитивный интерфейс для работы с терминологическими базами знаний.

## Основные возможности

- **Управление терминами**: Создание, редактирование и удаление терминов с их определениями
- **Семантические связи**: Установка связей между терминами (is_a, part_of, related_to и др.)
- **Визуализация**: Интерактивные графы для отображения связей между терминами
- **Пользовательские роли**: Разделение на студентов и преподавателей с разными правами доступа
- **Персонализация**: Сохранение избранных терминов и отслеживание просмотров
- **ИИ интеграция**: Интеграция с BotHub API для расширенной функциональности

## Технологический стек

### Backend
- **Django 5.2.1** - веб-фреймворк
- **Django REST Framework 3.16.0** - API
- **Django REST Framework Simple JWT 5.5.0** - аутентификация
- **PostgreSQL** - база данных
- **Pillow** - обработка изображений
- **Requests** - HTTP клиент

### Frontend
- **React 18.2.0** - пользовательский интерфейс
- **Ant Design 5.25.2** - UI компоненты
- **React Router DOM 6.22.0** - маршрутизация
- **Axios 1.9.0** - HTTP клиент
- **React Force Graph 2D** - визуализация графов
- **Vis.js** - дополнительные компоненты визуализации
- **Styled Components** - стилизация

## Структура проекта

```
semantic_core/
├── backend/
│   ├── semantic_core/          # Основные настройки Django
│   ├── core/                   # Основное приложение
│   │   ├── models.py          # Модели данных
│   │   ├── views.py           # API представления
│   │   ├── serializers.py     # Сериализаторы
│   │   └── urls.py           # URL маршруты
│   ├── manage.py              # Django management
│   └── requirements.txt       # Python зависимости
├── frontend/
│   ├── src/
│   │   ├── components/        # React компоненты
│   │   ├── services/          # API сервисы
│   │   └── utils/            # Утилиты
│   ├── package.json          # Node.js зависимости
│   └── public/               # Статические файлы
└── media/                    # Загруженные файлы
```

## Установка и запуск

### Предварительные требования

- Python 3.8+
- Node.js 16+
- PostgreSQL 12+
- Git

### Backend установка

1. Клонируйте репозиторий:
```bash
git clone <repository-url>
cd semantic_core
```

2. Создайте виртуальное окружение:
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# или
venv\Scripts\activate     # Windows
```

3. Установите зависимости:
```bash
pip install -r requirements.txt
```

4. Настройте базу данных PostgreSQL:
```sql
CREATE DATABASE SemanticLinks;
CREATE USER postgres WITH PASSWORD '1234';
GRANT ALL PRIVILEGES ON DATABASE SemanticLinks TO postgres;
```

5. Выполните миграции:
```bash
python manage.py migrate
```

6. Создайте суперпользователя:
```bash
python manage.py createsuperuser
```

7. Запустите сервер разработки:
```bash
python manage.py runserver
```

### Frontend установка

1. Перейдите в директорию frontend:
```bash
cd frontend
```

2. Установите зависимости:
```bash
npm install
```

3. Запустите сервер разработки:
```bash
npm start
```

Приложение будет доступно по адресу: http://localhost:3000

## Конфигурация

### Переменные окружения

Создайте файл `.env` в корне проекта:

```env
SECRET_KEY=your-secret-key
DEBUG=True
DATABASE_URL=postgresql://postgres:1234@localhost:5432/SemanticLinks
BOTHUB_API_KEY=your-bothub-api-key
BOTHUB_API_URL=https://bothub.chat/api/v2/openai/v1/chat/completions
```

### Настройки базы данных

В файле `semantic_core/settings.py` настройте подключение к базе данных:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'SemanticLinks',
        'USER': 'postgres',
        'PASSWORD': '1234',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

## API Endpoints

### Аутентификация
- `POST /api/token/` - получение JWT токена
- `POST /api/token/refresh/` - обновление токена

### Термины
- `GET /api/terms/` - список терминов
- `POST /api/terms/` - создание термина
- `GET /api/terms/{id}/` - детали термина
- `PUT /api/terms/{id}/` - обновление термина
- `DELETE /api/terms/{id}/` - удаление термина

### Связи
- `GET /api/links/` - список связей
- `POST /api/links/` - создание связи
- `DELETE /api/links/{id}/` - удаление связи

### Пользователи
- `GET /api/profile/` - профиль пользователя
- `PUT /api/profile/` - обновление профиля

## Модели данных

### Term (Термин)
- `name` - название термина
- `definition` - определение
- `discipline` - связанная дисциплина
- `course` - связанный курс
- `specialty` - связанная специальность
- `created_by` - создатель
- `created_at` - дата создания
- `updated_at` - дата обновления

### SemanticLink (Семантическая связь)
- `source` - исходный термин
- `target` - целевой термин
- `link_type` - тип связи

### Profile (Профиль)
- `user` - связанный пользователь
- `role` - роль (student/teacher)
- `profile_picture` - фото профиля
- `patronymic` - отчество
- `course` - курс
- `specialty` - специальность

## Разработка

### Создание миграций
```bash
python manage.py makemigrations
python manage.py migrate
```

### Загрузка тестовых данных
```bash
python manage.py load_test_data
```

### Запуск тестов
```bash
python manage.py test
```

## Лицензия

Этот проект распространяется под лицензией MIT.

## Авторы

- Разработано для образовательных целей

## Поддержка

При возникновении проблем создайте issue в репозитории проекта. 