require('dotenv').config();
const axios  = require('axios');
const fs     = require('fs');
const path   = require('path');

// Create images directory
const IMG_DIR = path.join(__dirname, '../media/images');
if (!fs.existsSync(IMG_DIR)) fs.mkdirSync(IMG_DIR, { recursive: true });

/**
 * Generate image from topic using Pollinations.ai (FREE)
 * No API key needed!
 */
async function generateImage(topic) {
  console.log(' Generating image for:', topic);

  // Build a good image prompt from topic
  const imagePrompt = `${topic}, professional, vibrant colors, social media post, high quality, 4k`;
  const encoded     = encodeURIComponent(imagePrompt);
  const imageUrl    = `https://image.pollinations.ai/prompt/${encoded}?width=1080&height=1080&nologo=true`;

  console.log('   Fetching from Pollinations.ai...');

  const response = await axios.get(imageUrl, {
    responseType: 'arraybuffer',
    timeout:      60000,
  });

  // Save image locally
  const filename  = `post_${Date.now()}.jpg`;
  const filepath  = path.join(IMG_DIR, filename);
  fs.writeFileSync(filepath, response.data);

  console.log('✅ Image saved:', filepath);
  return {
    filepath,
    filename,
    url: imageUrl,
  };
}

module.exports = { generateImage };