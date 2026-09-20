# SemanticLinks

SemanticLinks is a full-stack educational web application for creating, managing and visualizing semantic relationships between terms.

The project combines a React frontend with a Django REST API, JWT authentication, PostgreSQL persistence, role-based student/teacher functionality and optional BotHub-powered AI features.

## Features

- create, edit and delete terms;
- connect terms with semantic relationships;
- visualize relationships as an interactive graph;
- register and authenticate users;
- separate student and teacher workflows;
- save terms and track viewed terms;
- manage terms as a teacher;
- use an AI assistant for term parsing and recommendations;
- manage a user profile.

## Stack

**Frontend:** React 18, React Router, Ant Design, Styled Components, Vis Network, Vis Data.

**Backend:** Django 5.2, Django REST Framework, Simple JWT, PostgreSQL, Requests, Pillow, python-dotenv.

## Repository structure

```text
SemanticLinks_/
├── .env.example
├── ENV_SETUP.md
├── README.md
└── semantic_core/
    ├── manage.py
    ├── requirements.txt
    ├── semantic_core/        # Django settings and root URLs
    ├── core/                 # models, serializers, views and API URLs
    └── frontend/             # React application
```

## Local setup

### Requirements

- Python 3.10+ recommended;
- Node.js 18+ recommended;
- PostgreSQL;
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/GrAnD14/SemanticLinks_.git
cd SemanticLinks_
```

### 2. Create local configuration

Copy the example file in the repository root:

```bash
cp .env.example .env
```

Windows Command Prompt:

```bat
copy .env.example .env
```

Open `.env` and replace the placeholders with your local Django and PostgreSQL configuration. Add BotHub configuration only if you want to use the AI features.

See `ENV_SETUP.md` for details.

### 3. Create the PostgreSQL database

Create the database referenced by `DB_NAME` in your local `.env` file.

For the default example name:

```sql
CREATE DATABASE "SemanticLinks";
```

The PostgreSQL account configured in `.env` must have access to that database.

### 4. Start the backend

From the repository root:

```bash
cd semantic_core
python -m venv venv
```

Activate the virtual environment.

Linux/macOS:

```bash
source venv/bin/activate
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies and apply migrations:

```bash
pip install -r requirements.txt
python manage.py migrate
```

Optional demo/test data:

```bash
python manage.py load_test_data
```

Start Django:

```bash
python manage.py runserver
```

Backend: `http://127.0.0.1:8000/`

API root: `http://127.0.0.1:8000/api/`

### 5. Start the frontend

Open a second terminal from the repository root:

```bash
cd semantic_core/frontend
npm install
npm start
```

Frontend: `http://localhost:3000/`

Keep both Django and React running while using the application locally.

## Using the application

1. Open `http://localhost:3000/`.
2. Register an account or sign in.
3. Authenticated users can open the semantic graph and AI assistant.
4. Student users can work with saved terms.
5. Teacher users can open term management.
6. Authenticated users can open their profile.
7. AI parsing and recommendation features require BotHub configuration in the local `.env` file.

## Main API routes

All application routes are under `/api/`.

- `/api/register/`
- `/api/login/`
- `/api/users/me/`
- `/api/terms/`
- `/api/terms/query/`
- `/api/links/`
- `/api/saved-terms/`
- `/api/recommendations/`
- `/api/process-sentence/`
- `/api/bothub/parse_terms/`

## Development checks

Backend tests:

```bash
cd semantic_core
python manage.py test
```

Frontend tests:

```bash
cd semantic_core/frontend
npm test
```

Production frontend build:

```bash
npm run build
```

## Security

Access rules, teacher approval, signing-key rotation, and migration instructions:
[SECURITY.md](SECURITY.md).

- Keep local environment files outside version control.
- Track only placeholder configuration in `.env.example`.
- Rotate any credential that was previously committed.
- BotHub configuration is read by the Django backend rather than bundled into React.

## License

MIT.
