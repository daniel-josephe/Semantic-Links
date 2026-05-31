# Деплой SemanticLinks

## Почему на GitHub виден только README

Страница репозитория (`github.com/.../SemanticLinks_`) всегда показывает `README.md` — это не сайт приложения.

Сайт с React открывается по адресу **GitHub Pages** (после настройки ниже):

**https://grand14.github.io/SemanticLinks_/**

---

## 1. Включить GitHub Pages (один раз)

1. Репозиторий → **Settings** → **Pages**
2. **Build and deployment** → Source: **GitHub Actions**
3. После push в `main` workflow `Deploy frontend to GitHub Pages` соберёт React и опубликует сайт

Проверка: **Actions** → зелёная галочка у последнего workflow → ссылка в **Settings → Pages**.

---

## 2. Локальный запуск (как раньше)

**Backend:**

```bash
cd semantic_core
python -m venv venv
# Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Frontend:**

```bash
cd semantic_core/frontend
npm install
npm start
```

Откройте http://localhost:3000

---

## 3. API для сайта на Pages

На GitHub Pages работает только **статический фронт**. Django на Pages не запускается.

Чтобы логин и данные работали с опубликованного сайта:

1. Задеплойте бэкенд (Render, Railway, VPS и т.д.) с HTTPS, например `https://your-api.example.com`
2. В репозитории GitHub: **Settings** → **Secrets and variables** → **Actions** → **Variables**
3. Добавьте переменную: `REACT_APP_API_URL` = `https://your-api.example.com` (без `/api` в конце)
4. Перезапустите workflow (Actions → Deploy frontend → Re-run)

Локально по умолчанию API: `http://127.0.0.1:8000`

---

## 4. CORS на Django

В `semantic_core/semantic_core/settings.py` для продакшена добавьте origin Pages:

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "https://grand14.github.io",
]
```

---

## 5. Ручная сборка фронта

```bash
cd semantic_core/frontend
npm ci
npm run build
```

Папка `build/` — готовый статический сайт.
