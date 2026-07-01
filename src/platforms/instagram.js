require('dotenv').config();
const axios = require('axios');

const PAGE_ID    = process.env.INSTAGRAM_PAGE_ID;
const PAGE_TOKEN = process.env.FACEBOOK_PAGE_TOKEN;  // Same token works for Instagram

/**
 * Post an image + caption to Instagram Business account
 * Requires: Instagram Business Account linked to a Facebook Page
 * 
 * @param {object} param0 - { caption, imageUrl }
 * imageUrl must be a PUBLIC URL (Instagram fetches it from the internet)
 */
async function postToInstagram({ caption, imageUrl }) {
  if (!imageUrl) {
    // No image URL provided — return content ready status
    console.log('Instagram caption ready (no image URL provided):');
    console.log(' ', caption.substring(0, 100) + '...');
    return {
      platform: 'instagram',
      status: 'ready',
      note: 'Provide imageUrl in request body to publish automatically.',
      caption,
    };
  }

  const BASE = `https://graph.facebook.com/v18.0/${PAGE_ID}`;

  // Step 1: Create a media container
  const containerRes = await axios.post(`${BASE}/media`, null, {
    params: {
      image_url:    imageUrl,
      caption:      caption,
      access_token: PAGE_TOKEN,
    },
  });

  const creationId = containerRes.data.id;
  console.log('Instagram container created:', creationId);

  // Step 2: Publish the container
  const publishRes = await axios.post(`${BASE}/media_publish`, null, {
    params: {
      creation_id:  creationId,
      access_token: PAGE_TOKEN,
    },
  });

  return {
    platform: 'instagram',
    status: 'published',
    postId: publishRes.data.id,
    url: `https://instagram.com/p/${publishRes.data.id}`,
  };
}

module.exports = { postToInstagram };
