# APEX 40+ | Millisecond Placement Command Center

Personal high-precision placement preparation & millisecond study tracker designed for **40+ LPA** readiness with a **July 1, 2027** target countdown and **56 standard modules (224 tickable topics)** across Striver DSA, Basic ML, Good ML/DL, GenAI/LLMs, and WebD.

## Local Launch (Zero `npm install` Needed)

Double-click `start.bat` or run:
```powershell
node server/index.js --open
```

When `TURSO_DATABASE_URL` is not set, it runs 100% locally using Node 24's built-in SQLite (`data/apex40.db`).

---

## 100% Free Cloud Deployment (No Credit Card Required)

Because free serverless/container tiers wipe local container disks, cloud deployment uses **Turso Free** (persistent SQLite cloud over HTTP, no card required) paired with **Vercel Free** (fastest, never sleeps) or **Render Free**.

### Step 1: Create Your Free Turso SQLite Database (No Credit Card)
1. Go to [turso.tech](https://turso.tech) and sign in with GitHub (Starter plan is free forever, no card needed).
2. Create a database (e.g., `apex40`, choose nearest region like `ap-south-1` / Mumbai or Tokyo).
3. Copy your two credentials from the database dashboard:
   - `TURSO_DATABASE_URL` (looks like `libsql://apex40-...turso.io`)
   - **Create Token** -> `TURSO_AUTH_TOKEN`

### Step 2: Push `C:\Users\ajayk\Desktop\placed_planer` to GitHub
```powershell
cd C:\Users\ajayk\Desktop\placed_planer
git add .
git commit -m "Add free Vercel + Turso cloud support"
git push -u origin main
```
*(If you haven't initialized git yet: `git init`, `git branch -M main`, `git remote add origin <REPO_URL>`.)*

### Step 3A: Deploy on Vercel Free (Recommended — Fast CDN, Zero Cold-Start Sleep on UI)
1. Go to [vercel.com](https://vercel.com) and sign in with GitHub (Hobby plan is free, no card required).
2. Click **Add New -> Project** and import your GitHub repo (`placed_planer`).
3. Keep Framework Preset as **Other** (`vercel.json` automatically configures `public/` + `/api/index.js`).
4. Expand **Environment Variables** and add:
   - `TURSO_DATABASE_URL` = *(your Turso URL)*
   - `TURSO_AUTH_TOKEN` = *(your Turso token)*
   - `ACCESS_PASSCODE` = *(your private secret passcode)*
   - Optional: `GEMINI_API_KEY` or `OPENAI_API_KEY`
5. Click **Deploy** to get your live `https://...vercel.app` link!

### Step 3B: Alternative — Deploy on Render Free (`render.yaml`)
1. Go to [render.com](https://render.com) -> **New -> Blueprint** and connect your GitHub repo (`render.yaml` uses `plan: free` with no paid disk).
2. Paste `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and `ACCESS_PASSCODE` when prompted.
3. Click **Apply**. *(Note: Render Free sleeps after 15 minutes of inactivity and takes ~30-50s to wake on the first visit, whereas Vercel does not.)*

> **Note:** Setting `ACCESS_PASSCODE` automatically enables the private passcode login lock (`HttpOnly` signed session cookie) while keeping `/api/health` open for platform health checks.
