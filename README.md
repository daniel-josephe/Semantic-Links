

# SemanticLinks

### An interactive platform for building, exploring, and managing semantic relationships between educational concepts.

SemanticLinks is a full-stack educational web application designed to organize knowledge through semantic connections between terms.

The platform allows students and teachers to explore relationships between concepts, manage educational terminology, and visualize structured knowledge through an interactive graph.

It combines a React frontend, Django REST API, PostgreSQL database, JWT authentication, role-based access control, and optional AI-powered functionality.

<!-- Replace with an actual application screenshot -->
<img width="1812" height="971" alt="semantic" src="https://github.com/user-attachments/assets/98a65aed-8384-4fc4-a768-429218ce3f14" />

## Key Features

### Interactive Semantic Graph

- Visualize relationships between educational terms.
- Explore connections through an interactive graph.
- Support multiple relationship types: synonyms, antonyms, examples, causes, effects, and more.
- Filter graph data by discipline, course, and specialty.
- Interact with graph nodes and explore term information.
- Export graph visualizations as PNG images.

<!-- Replace with an actual graph screenshot -->
![Semantic Graph](docs/screenshots/semantic-graph.png)

### Authentication & User Management

- User registration and authentication.
- JWT-based authentication using access and refresh tokens.
- Role-based access control for students and teachers.
- Teacher approval workflow.
- Server-side permission validation.
- User profile management.

### Educational Workspace

- Create, edit, and manage educational terms.
- Establish semantic relationships between concepts.
- Save terms for later reference.
- Track viewed terms.
- Manage educational content within role-based permissions.

### AI Integration

- Optional integration with the BotHub API.
- AI-assisted term extraction from text.
- AI-powered assistant for educational queries.
- AI-assisted term processing and recommendations.
- Integration configured through backend environment variables.

AI functionality can be enabled by providing the required BotHub API credentials. The application does not require AI credentials for its core functionality.

<!-- Replace with an actual AI assistant screenshot -->
![AI Assistant](docs/screenshots/ai-assistant.png)

### Responsive Interface

- Responsive layouts for different screen sizes.
- Component-based frontend architecture.
- Interactive UI built with React and Ant Design.
- User-friendly navigation and content management.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 18, JavaScript, React Router |
| UI | Ant Design, Styled Components |
| Graph Visualization | Vis Network, Vis Data |
| Backend | Python, Django 5.2, Django REST Framework |
| Authentication | Simple JWT |
| Database | PostgreSQL |
| AI Integration | BotHub API |
| HTTP Requests | Fetch API, Requests |
| Development Tools | Git, GitHub, npm |

## Architecture

SemanticLinks follows a client-server architecture.

**Frontend**

The React application handles user interaction, graph visualization, navigation, and communication with the backend API.

**Backend**

The Django REST API handles business logic, authentication, authorization, data processing, and communication with external services.

**Database**

PostgreSQL stores user accounts, educational terms, semantic relationships, and user-specific data.

**AI Service**

The optional BotHub integration provides AI-assisted text processing, term extraction, and educational assistance.

```text
                    React Frontend
                          |
                          | HTTP / REST API
                          |
                    Django REST API
                     /      |      \
                    /       |       \
             PostgreSQL  JWT Auth  BotHub API
```

## Security & Access Control

Security-sensitive configuration and access control are handled on the backend.

### Authentication and Authorization

- JWT-based authentication with access and refresh tokens.
- Server-side permission checks on protected API endpoints.
- Separate student and teacher roles.
- Teacher approval workflow.
- Ownership validation for teacher-managed educational content.
- Permission checks are performed against current database records.

### Secret Management

- Django `SECRET_KEY` is loaded from environment variables rather than hardcoded into application settings.
- Third-party API credentials, including the BotHub API key, are configured on the backend and are not embedded into the frontend.
- Environment files (`.env`) are excluded from version control through `.gitignore`.
- Placeholder and known compromised Django signing keys are rejected during application startup.
- JWT signing uses the configured Django secret key.
- The repository includes documented procedures for secret rotation and deployment security checks.

### Security Remediation

A previously exposed Django `SECRET_KEY` was identified in the repository history.

The current implementation includes validation that prevents application startup with the compromised key. The key is not retained as a valid fallback for signature verification.

The repository also documents the required remediation procedure:

1. Generate a new independent secret key.
2. Replace the key in the deployment environment.
3. Restart the application with the updated configuration.
4. Verify that tokens signed with the old key are rejected.
5. Verify that authentication works with newly issued tokens.

Rotation of the secret in every deployed environment must be verified separately. Updating source code alone does not revoke a secret that may already have been exposed.

For additional details, see [SECURITY.md](SECURITY.md).

## Project Structure

```text
SemanticLinks_/
├── .env.example
├── .gitignore
├── README.md
├── SECURITY.md
├── ENV_SETUP.md
└── semantic_core/
    ├── manage.py
    ├── requirements.txt
    ├── semantic_core/
    │   ├── settings.py
    │   └── urls.py
    ├── core/
    │   ├── models.py
    │   ├── serializers.py
    │   ├── views.py
    │   └── urls.py
    └── frontend/
        ├── package.json
        └── src/
```

## Local Development

### Requirements

- Python 3.10+
- Node.js 18+
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/daniel-josephe/SemanticLinks_.git
cd SemanticLinks_
```

### 2. Configure Environment Variables

Copy the example configuration:

```bash
cp .env.example .env
```

On Windows Command Prompt:

```bat
copy .env.example .env
```

Configure the required environment variables in `.env`, including:

- Django `SECRET_KEY`.
- PostgreSQL connection settings.
- Allowed hosts and frontend origins.
- BotHub credentials, if AI functionality is required.

Never commit the actual `.env` file or real API credentials to the repository.

See [ENV_SETUP.md](ENV_SETUP.md) for detailed configuration instructions.

### 3. Configure PostgreSQL

Create the database referenced by `DB_NAME` in your environment configuration.

For the default example database name:

```sql
CREATE DATABASE "SemanticLinks";
```

Make sure the PostgreSQL user configured in `.env` has access to the database.

### 4. Start the Backend

Navigate to the backend directory:

```bash
cd semantic_core
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Linux/macOS:

```bash
source venv/bin/activate
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Apply database migrations:

```bash
python manage.py migrate
```

Start the Django development server:

```bash
python manage.py runserver
```

Backend: `http://127.0.0.1:8000/`

API root: `http://127.0.0.1:8000/api/`

### 5. Start the Frontend

Open a separate terminal:

```bash
cd semantic_core/frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm start
```

Frontend: `http://localhost:3000/`

Keep both frontend and backend servers running while using the application locally.

## Main API Routes

Application API endpoints are available under `/api/`.

| Endpoint | Purpose |
|---|---|
| `/api/register/` | User registration |
| `/api/login/` | User authentication |
| `/api/users/me/` | Current user information |
| `/api/terms/` | Educational terms |
| `/api/terms/query/` | Term queries |
| `/api/links/` | Semantic relationships |
| `/api/saved-terms/` | Saved terms |
| `/api/recommendations/` | Recommendations |
| `/api/process-sentence/` | Text and term processing |
| `/api/bothub/parse_terms/` | AI-assisted term extraction |

## Testing

The repository includes backend and frontend testing workflows.

### Backend Tests

```bash
cd semantic_core
python manage.py test
```

### Frontend Tests

```bash
cd semantic_core/frontend
npm test
```

### Production Build

```bash
npm run build
```

The repository also includes a GitHub Actions CI workflow for automated checks.

## Future Improvements

- Expanded graph exploration and filtering.
- Improved AI-assisted knowledge discovery.
- Enhanced mobile experience.
- Additional educational analytics.
- Expanded automated test coverage.
- Further improvements to application deployment and monitoring.

## Author

**Daniil**

Full-Stack Developer

- GitHub: [@daniel-josephe](https://github.com/daniel-josephe)

---

*SemanticLinks — connecting concepts, visualizing knowledge.*
