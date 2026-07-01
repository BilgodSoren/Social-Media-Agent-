# 🚀 Social Media AI Auto Poster

AI-powered automation: Write a topic → AI generates content → Posts to YouTube, Instagram & Facebook.

---

## 📁 Project Structure

```
social-media-bot/
├── src/
│   ├── server.js          ← Main Express server (webhook endpoint)
│   ├── ai.js              ← OpenAI content generator
│   ├── logger.js          ← Saves results to logs/posts.json
│   ├── setup.js           ← One-time YouTube auth setup
│   └── platforms/
│       ├── youtube.js     ← YouTube API module
│       ├── instagram.js   ← Instagram Graph API module
│       └── facebook.js    ← Facebook Graph API module
├── n8n-workflows/
│   └── social-poster.json ← Import into n8n
├── logs/                  ← Auto-created, stores post history
├── .env.example           ← Copy to .env and fill in keys
└── package.json
```

---

## ⚡ Quick Start (VS Code Terminal)

### Step 1 — Install dependencies
```bash
npm install
npm install -g n8n
```

### Step 2 — Set up environment
```bash
cp .env.example .env
# Open .env and fill in your API keys
```

### Step 3 — Start the Node.js server (Terminal 1)
```bash
npm run dev
# Running at http://localhost:3000
```

### Step 4 — Start n8n (Terminal 2)
```bash
npm run n8n
# Dashboard at http://localhost:5678
```

### Step 5 — Import workflow into n8n
1. Go to http://localhost:5678
2. Click "Workflows" → "Import from file"
3. Select `n8n-workflows/social-poster.json`
4. Click "Activate"

### Step 6 — Test it!
```bash
curl -X POST http://localhost:3000/webhook/post \
  -H "Content-Type: application/json" \
  -d '{"topic": "Top 5 AI tools in 2025", "platforms": ["facebook"]}'
```

---

## 🔑 Getting API Keys (all free)

### OpenAI
1. Go to https://platform.openai.com/api-keys
2. Create key → paste into .env as OPENAI_API_KEY

### Facebook & Instagram
1. Go to https://developers.facebook.com
2. Create App → Add "Facebook Login" + "Instagram Graph API"
3. Get Page Access Token from Graph API Explorer
4. Paste into .env

### YouTube
1. Go to https://console.cloud.google.com
2. Create project → Enable "YouTube Data API v3"
3. Create OAuth 2.0 credentials (Web App)
4. Paste Client ID + Secret into .env
5. Run: `node src/setup.js` to get refresh token

---

## 🧪 Test without API keys

Test just the AI content generation:
```bash
curl -X POST http://localhost:3000/test/generate \
  -H "Content-Type: application/json" \
  -d '{"topic": "morning workout routine"}'
```
