require('dotenv').config();
const http  = require('http');
const https = require('https');

// ── Validate env vars before doing anything ───────────
const CLIENT_ID     = process.env.YOUTUBE_CLIENT_ID;
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;
const REDIRECT_URI  = 'http://localhost:3001/callback';

if (!CLIENT_ID || CLIENT_ID.includes('your-google')) {
  console.error('\n❌ YOUTUBE_CLIENT_ID is missing or still a placeholder in your .env file!');
  console.error('   Open .env and paste your real Client ID.\n');
  process.exit(1);
}
if (!CLIENT_SECRET || CLIENT_SECRET.includes('your-google')) {
  console.error('\n❌ YOUTUBE_CLIENT_SECRET is missing or still a placeholder in your .env file!');
  console.error('   Open .env and paste your real Client Secret.\n');
  process.exit(1);
}

// ── Build the OAuth URL manually (no googleapis needed) ──
const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube',
].join(' ');

const params = new URLSearchParams({
  client_id:     CLIENT_ID,
  redirect_uri:  REDIRECT_URI,
  response_type: 'code',
  scope:         SCOPES,
  access_type:   'offline',
  prompt:        'consent',
});

const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

console.log('\n🔐 YouTube Auth Setup');
console.log('─'.repeat(60));
console.log('✅ Client ID loaded:', CLIENT_ID.substring(0, 20) + '...');
console.log('─'.repeat(60));
console.log('\n📌 STEP 1: Open this URL in your browser:\n');
console.log(authUrl);
console.log('\n📌 STEP 2: Sign in with your Google account & allow permissions.');
console.log('📌 STEP 3: You will be redirected to localhost:3001 — this page');
console.log('           will show your token automatically.\n');

// ── Start local server to catch the callback ──────────
const server = http.createServer(async (req, res) => {
  if (!req.url || !req.url.startsWith('/callback')) {
    res.end('Waiting for Google callback...');
    return;
  }

  const urlObj = new URL(req.url, 'http://localhost:3001');
  const code   = urlObj.searchParams.get('code');
  const error  = urlObj.searchParams.get('error');

  if (error) {
    res.writeHead(400);
    res.end(`<h2>❌ Error: ${error}</h2><p>Close this tab and try again.</p>`);
    console.error('\n❌ Google returned error:', error);
    server.close();
    return;
  }

  if (!code) {
    res.writeHead(400);
    res.end('<h2>❌ No code received.</h2>');
    server.close();
    return;
  }

  // Exchange code for tokens
  console.log('\n✅ Got auth code! Exchanging for refresh token...');

  const postData = new URLSearchParams({
    code,
    client_id:     CLIENT_ID,
    client_secret: CLIENT_SECRET,
    redirect_uri:  REDIRECT_URI,
    grant_type:    'authorization_code',
  }).toString();

  const tokenReq = https.request({
    hostname: 'oauth2.googleapis.com',
    path:     '/token',
    method:   'POST',
    headers: {
      'Content-Type':   'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(postData),
    },
  }, (tokenRes) => {
    let body = '';
    tokenRes.on('data', chunk => body += chunk);
    tokenRes.on('end', () => {
      try {
        const tokens = JSON.parse(body);

        if (tokens.error) {
          res.end(`<h2>❌ Token error: ${tokens.error_description}</h2>`);
          console.error('\n❌ Token exchange failed:', tokens.error_description);
          server.close();
          return;
        }

        // ── SUCCESS ──────────────────────────────────────
        res.end(`
          <html><body style="font-family:sans-serif;padding:40px;background:#0f0f0f;color:#fff">
          <h2>✅ Success! Copy your refresh token below:</h2>
          <pre style="background:#1a1a1a;padding:20px;border-radius:8px;word-break:break-all;color:#4ade80">
YOUTUBE_REFRESH_TOKEN=${tokens.refresh_token}
          </pre>
          <p>Paste this into your <strong>.env</strong> file, then close this tab.</p>
          </body></html>
        `);

        console.log('\n' + '═'.repeat(60));
        console.log('✅ SUCCESS! Add this to your .env file:');
        console.log('═'.repeat(60));
        console.log(`YOUTUBE_REFRESH_TOKEN=${tokens.refresh_token}`);
        console.log('═'.repeat(60) + '\n');

        server.close();

      } catch (e) {
        res.end('<h2>❌ Failed to parse token response</h2>`');
        console.error('Parse error:', e.message, body);
        server.close();
      }
    });
  });

  tokenReq.on('error', (e) => {
    res.end(`<h2>❌ Network error: ${e.message}</h2>`);
    console.error('Network error:', e.message);
    server.close();
  });

  tokenReq.write(postData);
  tokenReq.end();
});

server.listen(3001, () => {
  console.log('🟢 Waiting for Google to redirect to http://localhost:3001/callback ...\n');
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error('\n❌ Port 3001 is already in use!');
    console.error('   Run this command to free it:  npx kill-port 3001');
    console.error('   Then run setup.js again.\n');
  } else {
    console.error('Server error:', e.message);
  }
  process.exit(1);
});







// require('dotenv').config();
// const { google } = require('googleapis');
// const http  = require('http');
// // const open  = require('open');
// const open = require('open')
// const readline = require('readline'); 

// // This script runs ONCE to get your YouTube refresh token
// // Run: node src/setup.js

// const oauth2Client = new google.auth.OAuth2(
//   process.env.YOUTUBE_CLIENT_ID,
//   process.env.YOUTUBE_CLIENT_SECRET,
//   'http://localhost:3001/callback'
// );

// const SCOPES = [
//   'https://www.googleapis.com/auth/youtube.upload',
//   'https://www.googleapis.com/auth/youtube',
// ];

// const authUrl = oauth2Client.generateAuthUrl({
//   access_type: 'offline',
//   scope: SCOPES,
//   prompt: 'consent',
// });

// console.log('\n🔐 YouTube Auth Setup\n');
// console.log('1. Opening browser for Google login...');
// console.log('   URL:', authUrl);
// console.log('\n2. After login, copy the code from the URL and paste it below.\n');

// // Start a tiny server to catch the OAuth callback
// const server = http.createServer(async (req, res) => {
//   if (!req.url.startsWith('/callback')) return;

//   const code = new URL(req.url, 'http://localhost:3001').searchParams.get('code');
//   if (!code) { res.end('No code found'); return; }

//   res.end('<h2>✅ Success! You can close this tab.</h2>');
//   server.close();

//   const { tokens } = await oauth2Client.getToken(code);
//   console.log('\n✅ Got your tokens!\n');
//   console.log('Add this to your .env file:');
//   console.log('─'.repeat(50));
//   console.log(`YOUTUBE_REFRESH_TOKEN=${tokens.refresh_token}`);
//   console.log('─'.repeat(50));
// });

// server.listen(3001, () => {
//   console.log('Auth server listening on http://localhost:3001');
//   // Try to open browser automatically
//   try { require('child_process').exec(`start ${authUrl}`); } catch {}
// });

