# Environment setup

SemanticLinks reads local configuration from the repository-root `.env` file.

1. Copy `.env.example` to `.env`.
2. Replace the placeholder values with your local configuration.
3. Configure Django, PostgreSQL and (optionally) the BotHub integration using the variable names already listed in `.env.example`.
4. Keep `.env` local. It is ignored by Git and must not be committed.

The backend loads `.env` automatically through `python-dotenv`.

BotHub configuration is optional for starting the application, but the AI assistant and recommendation features require a working BotHub configuration.

For the complete backend and frontend startup procedure, see `README.md`.
