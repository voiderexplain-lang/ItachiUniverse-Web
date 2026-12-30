# Itachi Universe — React + FastAPI (`appx_api.py`)

## Setup

1. Copy your existing `appx_api.py` (containing `AppxManager`) into this project root.
2. Copy `.env.example` to `.env` and set your `WEB_PIN` and `WEB_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Install frontend dependencies and build `dist/`:
   ```bash
   npm install
   npm run build
   ```
5. Run the single production server (serves API + `dist/`):
   ```bash
   python web_app.py
   ```
   Open `http://127.0.0.1:8000` (or `$PORT`).

## Development Mode (with Vite proxy)
- Terminal 1: `python web_app.py`
- Terminal 2: `npm run dev` (proxies `/api` to `http://127.0.0.1:8000`)
