require('dotenv').config();
const axios = require('axios');

const PAGE_ID    = process.env.FACEBOOK_PAGE_ID;
const PAGE_TOKEN = process.env.FACEBOOK_PAGE_TOKEN;

async function postToFacebook({ post, imageUrl, link }) {
  console.log('📘 Posting to Facebook...');
  console.log('   PAGE_ID:', PAGE_ID);
  console.log('   TOKEN:', PAGE_TOKEN ? PAGE_TOKEN.substring(0,15)+'...' : 'MISSING');

  if (!PAGE_ID || !PAGE_TOKEN) {
    throw new Error('FACEBOOK_PAGE_ID or FACEBOOK_PAGE_TOKEN missing in .env');
  }

  const BASE = `https://graph.facebook.com/v21.0/${PAGE_ID}`;

  let endpoint = `${BASE}/feed`;
  const params = {
    access_token: PAGE_TOKEN,
    message:      post,
  };

  if (imageUrl) {
    endpoint      = `${BASE}/photos`;
    params.url     = imageUrl;
    params.caption = post;
    delete params.message;
  }

  if (link && !imageUrl) {
    params.link = link;
  }

  try {
    const response = await axios.post(endpoint, null, { params });
    console.log('✅ Facebook post published! ID:', response.data.id);
    return {
      platform: 'facebook',
      status:   'published',
      postId:   response.data.id,
      url:      `https://facebook.com/${PAGE_ID}/posts/${response.data.id}`,
    };
  } catch (err) {
    const errMsg = err.response?.data?.error?.message || err.message;
    console.error('❌ Facebook error:', errMsg);
    throw new Error(errMsg);
  }
}

module.exports = { postToFacebook };