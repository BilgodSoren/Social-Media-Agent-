require('dotenv').config();
const https = require('http');

async function generateContent(topic) {
  console.log('🤖 Calling local Ollama AI (free, no API key)...');

  const prompt = `You are a professional social media manager.
Given this topic: "${topic}"

Generate engaging content for 3 platforms.
Return ONLY valid JSON with no markdown, no backticks, no extra text outside the JSON:

{
  "youtube": {
    "title": "Catchy video title under 70 characters",
    "description": "Full YouTube description 150-200 words with hashtags at end"
  },
  "instagram": {
    "caption": "Instagram caption with emojis 100-150 words plus 20 hashtags at end"
  },
  "facebook": {
    "post": "Facebook post conversational 100-150 words ending with a question"
  }
}`;

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model:  'llama3.2',
      prompt: prompt,
      stream: false,
    });

    const req = https.request({
      hostname: 'localhost',
      port:     11434,
      path:     '/api/generate',
      method:   'POST',
      headers: {
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed  = JSON.parse(data);
          const raw     = parsed.response.trim();
          const cleaned = raw.replace(/```json|```/g, '').trim();

          // Extract JSON from response
          const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
          if (!jsonMatch) throw new Error('No JSON found in response');

          const content = JSON.parse(jsonMatch[0]);
          console.log('✅ AI content generated!');
          resolve(content);
        } catch (e) {
          reject(new Error('Failed to parse AI response: ' + e.message));
        }
      });
    });

    req.on('error', (e) => {
      if (e.code === 'ECONNREFUSED') {
        reject(new Error('❌ Ollama is not running! Open a terminal and run: ollama serve'));
      } else {
        reject(e);
      }
    });

    req.write(body);
    req.end();
  });
}

module.exports = { generateContent };