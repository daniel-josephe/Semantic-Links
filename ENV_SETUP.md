# Environment setup

## BotHub API

The BotHub API key is stored outside the repository using environment variables.

1. Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Windows:

```powershell
copy .env.example .env
```

2. Add your BotHub key:

```env
BOTHUB_API_KEY=your-bothub-api-key
BOTHUB_API_URL=https://bothub.chat/api/v2/openai/v1/chat/completions
```

3. Do not commit `.env` files. They are ignored by Git.

The backend reads the key through Django settings using environment variables.