require('dotenv').config();
const { google } = require('googleapis');

// Set up OAuth2 client
const oauth2Client = new google.auth.OAuth2(
  process.env.YOUTUBE_CLIENT_ID,
  process.env.YOUTUBE_CLIENT_SECRET,
  process.env.YOUTUBE_REDIRECT_URI
);

oauth2Client.setCredentials({
  refresh_token: process.env.YOUTUBE_REFRESH_TOKEN,
});

const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

/**
 * Post a video metadata / community post to YouTube
 * NOTE: For actual video upload, you need a video file (Buffer or stream).
 * This posts a "community post" or schedules metadata for a video.
 */
async function postToYouTube({ title, description }) {
  // ── Option A: Community Post (no video file needed) ──────────────────────
  // YouTube API doesn't support community posts via API for all accounts.
  // Use this placeholder which logs the content for manual upload if needed.

  console.log('YouTube content ready:');
  console.log('  Title:', title);
  console.log('  Description:', description.substring(0, 80) + '...');

  // ── Option B: Upload a real video (uncomment if you have a video file) ──
  /*
  const fs = require('fs');
  const response = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: { title, description, tags: ['ai', 'automation'], categoryId: '22' },
      status: { privacyStatus: 'public' },
    },
    media: {
      body: fs.createReadStream('./video.mp4'),
    },
  });
  return { id: response.data.id, url: `https://youtube.com/watch?v=${response.data.id}` };
  */

  // Return simulated success for now
  return {
    platform: 'youtube',
    status: 'ready',
    title,
    note: 'Video metadata ready. Upload video file to publish.',
  };
}

/**
 * Generate the OAuth2 URL to get your refresh token (run once)
 */
function getAuthUrl() {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/youtube.upload',
            'https://www.googleapis.com/auth/youtube'],
  });
}

module.exports = { postToYouTube, getAuthUrl };
