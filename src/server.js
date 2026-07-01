require('dotenv').config();
const express = require('express');
const app = express();
app.use(express.json());

const { generateContent } = require('./ai');
const { postToYouTube }    = require('./platforms/youtube');
const { postToInstagram }  = require('./platforms/instagram');
const { postToFacebook }   = require('./platforms/facebook');
const { logResult }        = require('./logger');


const { generateImage } = require('./imageGenerator');
const { generateVideo } = require('./videoGenerator');

const PORT = process.env.PORT || 3000;

// ── Health check ─────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Social Media Bot is running 🚀' });
});
// ── Main Webhook (called by n8n or manually) ──────────
app.post('/webhook/post', async (req, res) => {
  const { topic, platforms = ['youtube', 'instagram', 'facebook'] } = req.body;

  if (!topic) {
    return res.status(400).json({ error: 'topic is required' });
  }

  console.log(`\n📝 New post request: "${topic}"`);

  try {
    // 1. Generate AI content for all platforms
    console.log('🤖 Generating AI content...');
    const content = await generateContent(topic);
    console.log('✅ Content generated!');

    const results = {};

    // 2. Post to each requested platform
    for (const platform of platforms) {
      console.log(`📤 Posting to ${platform}...`);
      try {
        if (platform === 'youtube')   results.youtube   = await postToYouTube(content.youtube);
        if (platform === 'instagram') results.instagram = await postToInstagram(content.instagram);
        if (platform === 'facebook')  results.facebook  = await postToFacebook(content.facebook);
        console.log(`✅ ${platform} done!`);
      } catch (err) {
        console.error(`❌ ${platform} failed:`, err.message);
        results[platform] = { error: err.message };
      }
    }

    // 3. Log everything
    await logResult({ topic, content, results });

    res.json({ success: true, topic, results });

  } catch (err) {
    console.error('❌ Fatal error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Manual test route ─────────────────────────────────
app.post('/test/generate', async (req, res) => {
  const { topic } = req.body;
  if (!topic) return res.status(400).json({ error: 'topic required' });
  const content = await generateContent(topic);
  res.json({ success: true, content });
});
// ── Test image generation ─────────────────────────────
app.post('/test/image', async (req, res) => {
  const { topic } = req.body;
  if (!topic) return res.status(400).json({ error: 'topic required' });
  try {
    const { generateImage } = require('./imageGenerator');
    const imageData = await generateImage(topic);
    res.json({ success: true, imageData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Test video generation ─────────────────────────────
app.post('/test/video', async (req, res) => {
  const { topic, imagePath } = req.body;
  if (!topic || !imagePath) return res.status(400).json({ error: 'topic and imagePath required' });
  try {
    const { generateVideo } = require('./videoGenerator');
    const videoData = await generateVideo({
      imagePath,
      title:    topic,
      subtitle: 'AI Generated Content',
      duration: 12,
    });
    res.json({ success: true, videoData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Browser UI ────────────────────────────────────────
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>🤖 Social Media AI Bot</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:sans-serif;background:#0a0a0a;color:#fff;min-height:100vh;display:flex;justify-content:center;align-items:flex-start;padding:40px 20px}
    .card{background:#111;border-radius:20px;padding:40px;width:100%;max-width:600px;border:1px solid #222}
    h1{font-size:26px;margin-bottom:6px}
    .sub{color:#666;font-size:14px;margin-bottom:28px}
    label{display:block;font-size:13px;color:#888;margin-bottom:6px;margin-top:18px}
    textarea{width:100%;padding:12px;border-radius:10px;border:1px solid #2a2a2a;background:#0a0a0a;color:#fff;font-size:14px;resize:vertical;min-height:70px}
    .row{display:flex;gap:12px;margin-top:18px;flex-wrap:wrap}
    .check{display:flex;align-items:center;gap:6px;font-size:14px;cursor:pointer;background:#1a1a1a;padding:8px 14px;border-radius:8px;border:1px solid #2a2a2a}
    .toggles{display:flex;gap:12px;margin-top:18px;flex-wrap:wrap}
    .toggle{display:flex;align-items:center;gap:8px;font-size:13px;color:#aaa}
    .btn{width:100%;margin-top:24px;padding:16px;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:none;border-radius:12px;font-size:16px;cursor:pointer;font-weight:700}
    .btn:disabled{background:#2a2a2a;color:#555;cursor:not-allowed}
    .progress{display:none;margin-top:20px}
    .step{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:8px;background:#1a1a1a;margin-bottom:8px;font-size:14px;color:#888;border:1px solid #2a2a2a}
    .step.active{color:#fff;border-color:#7c3aed;background:#1e1529}
    .step.done{color:#4ade80;border-color:#166534;background:#0f2318}
    .step.error{color:#f87171;border-color:#7f1d1d;background:#1c0f0f}
    .dot{width:8px;height:8px;border-radius:50%;background:#444;flex-shrink:0}
    .step.active .dot{background:#7c3aed}
    .step.done .dot{background:#4ade80}
    .step.error .dot{background:#f87171}
    .result{display:none;margin-top:24px}
    .img-preview{width:100%;border-radius:12px;margin-bottom:16px;border:1px solid #2a2a2a}
    .platform{background:#1a1a1a;border-radius:10px;padding:16px;margin-bottom:12px;border:1px solid #2a2a2a}
    .platform h4{font-size:12px;color:#666;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px}
    .platform p{font-size:14px;color:#ddd;line-height:1.7;white-space:pre-wrap}
    .err{color:#f87171;margin-top:16px;font-size:14px;display:none;padding:12px;background:#1c0f0f;border-radius:8px;border:1px solid #7f1d1d}
  </style>
</head>
<body>
<div class="card">
  <h1>🤖 Social Media AI Bot</h1>
  <p class="sub">Enter a topic → AI generates content + image + posts everywhere</p>

  <label>Your Topic / Idea</label>
  <textarea id="topic" placeholder="e.g. 5 tips for morning productivity in 2025..."></textarea>

  <label>Post to Platforms</label>
  <div class="row">
    <label class="check"><input type="checkbox" id="fb" checked> 📘 Facebook</label>
    <label class="check"><input type="checkbox" id="ig"> 📸 Instagram</label>
    <label class="check"><input type="checkbox" id="yt"> 📺 YouTube</label>
  </div>

  <label>Options</label>
  <div class="toggles">
    <label class="toggle"><input type="checkbox" id="genImg" checked> 🎨 Generate Image</label>
    <label class="toggle"><input type="checkbox" id="genVid"> 🎥 Generate Video</label>
  </div>

  <button class="btn" id="btn" onclick="run()">🚀 Generate & Post</button>
  <div class="err" id="err"></div>

  <div class="progress" id="progress">
    <div class="step" id="s1"><div class="dot"></div> Generating AI content...</div>
    <div class="step" id="s2"><div class="dot"></div> Creating ultra-realistic image...</div>
    <div class="step" id="s3"><div class="dot"></div> Generating cinematic video...</div>
    <div class="step" id="s4"><div class="dot"></div> Posting to platforms...</div>
  </div>

  <div class="result" id="result">
    <img id="img-preview" class="img-preview" style="display:none"/>
    <div class="platform" id="r-youtube" style="display:none">
      <h4>📺 YouTube</h4>
      <p id="yt-title"></p>
      <p id="yt-desc" style="margin-top:8px;color:#888"></p>
    </div>
    <div class="platform" id="r-instagram" style="display:none">
      <h4>📸 Instagram</h4>
      <p id="ig-cap"></p>
    </div>
    <div class="platform" id="r-facebook" style="display:none">
      <h4>📘 Facebook</h4>
      <p id="fb-post"></p>
    </div>
  </div>
</div>

<script>
  function setStep(id, state) {
    const el = document.getElementById(id);
    el.className = 'step ' + state;
  }

  async function run() {
    const topic = document.getElementById('topic').value.trim();
    if (!topic) { alert('Enter a topic first!'); return; }

    const platforms = [];
    if (document.getElementById('fb').checked) platforms.push('facebook');
    if (document.getElementById('ig').checked) platforms.push('instagram');
    if (document.getElementById('yt').checked) platforms.push('youtube');
    if (!platforms.length) { alert('Select at least one platform!'); return; }

    const generateImg = document.getElementById('genImg').checked;
    const generateVid = document.getElementById('genVid').checked;

    document.getElementById('btn').disabled    = true;
    document.getElementById('btn').textContent = '⏳ Working...';
    document.getElementById('err').style.display    = 'none';
    document.getElementById('result').style.display = 'none';
    document.getElementById('progress').style.display = 'block';

    document.getElementById('s2').style.display = generateImg ? 'flex' : 'none';
    document.getElementById('s3').style.display = generateVid ? 'flex' : 'none';

    setStep('s1', 'active');

    try {
      const res = await fetch('/webhook/post', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ topic, platforms, generateImg, generateVid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unknown error');

      setStep('s1', 'done');
      if (generateImg) setStep('s2', 'done');
      if (generateVid) setStep('s3', 'done');
      setStep('s4', 'done');

      document.getElementById('result').style.display = 'block';

      if (data.imageData?.url) {
        const img = document.getElementById('img-preview');
        img.src   = data.imageData.url;
        img.style.display = 'block';
      }

      const c = data.content || {};
      if (c.youtube) {
        document.getElementById('r-youtube').style.display = 'block';
        document.getElementById('yt-title').textContent = c.youtube.title || '';
        document.getElementById('yt-desc').textContent  = c.youtube.description || '';
      }
      if (c.instagram) {
        document.getElementById('r-instagram').style.display = 'block';
        document.getElementById('ig-cap').textContent = c.instagram.caption || '';
      }
      if (c.facebook) {
        document.getElementById('r-facebook').style.display = 'block';
        document.getElementById('fb-post').textContent = c.facebook.post || '';
      }

    } catch(e) {
      setStep('s1', 'error');
      document.getElementById('err').textContent   = '❌ ' + e.message;
      document.getElementById('err').style.display = 'block';
    } finally {
      document.getElementById('btn').disabled    = false;
      document.getElementById('btn').textContent = '🚀 Generate & Post';
    }
  }
</script>
</body>
</html>
  `);
});


app.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`📡 Webhook ready at http://localhost:${PORT}/webhook/post`);
  console.log(`🔧 n8n dashboard at http://localhost:5678\n`);
});