# APEX 40+ | Millisecond Placement Command Center

Personal high-precision placement preparation & millisecond study tracker designed for **40+ LPA** readiness with a **July 1, 2027** target countdown and **56 standard modules (224 tickable topics)** across Striver DSA, Basic ML, Good ML/DL, GenAI/LLMs, and WebD.

## Local Launch (Zero `npm install` Needed)

Double-click `start.bat` or run:
```powershell
node server/index.js --open
```

## Cloud Deployment (Railway / Render / Fly.io)

This project includes a zero-dependency Node 24 `Dockerfile` and pre-configured manifests:

1. **Push `C:\Users\ajayk\Desktop\placed_planer` to a GitHub repository**:
   ```powershell
   cd C:\Users\ajayk\Desktop\placed_planer
   git init
   git add .
   git commit -m "Initial APEX 40+ deployment"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```

2. **Choose any host**:
   - **Railway (`railway.toml`)**:
     1. Create a New Project -> **Deploy from GitHub repo**.
     2. Add a **Volume** mounted at `/data`.
     3. Set Environment Variables:
        - `DATA_DIR=/data`
        - `ACCESS_PASSCODE=<your-secret-passcode>`
        - Optional: `GEMINI_API_KEY` or `OPENAI_API_KEY`
     4. Generate Domain under **Settings -> Networking**.
   - **Render (`render.yaml`)**:
     1. Click **New -> Blueprint** and connect your GitHub repo (`render.yaml` configures Docker, `/api/health`, and a 1GB persistent disk at `/data`).
     2. Enter your `ACCESS_PASSCODE` when prompted and click **Apply**.
   - **Fly.io (`fly.toml`)**:
     1. Install `flyctl` and run:
        ```powershell
        fly launch --no-deploy
        fly volumes create apex40_data --region bom --size 1
        fly secrets set ACCESS_PASSCODE="your-secret-passcode"
        fly deploy
        ```

> **Note:** Setting `ACCESS_PASSCODE` automatically enables the private passcode login lock (`HttpOnly` signed session cookie) while keeping `/api/health` open for platform health checks.
