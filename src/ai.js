require('dotenv').config();
const http = require('http');

async function callOllama(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model:  'llama3.2',
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.7,
        num_predict: 300,
      }
    });

    const req = http.request({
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
          const parsed = JSON.parse(data);
          resolve(parsed.response.trim());
        } catch (e) {
          reject(new Error('Ollama parse failed: ' + e.message));
        }
      });
    });

    req.on('error', (e) => {
      if (e.code === 'ECONNREFUSED')
        reject(new Error('Ollama not running! Run: ollama serve'));
      else
        reject(e);
    });

    req.setTimeout(120000);
    req.write(body);
    req.end();
  });
}

function extractJSON(raw) {
  // Remove markdown fences
  let cleaned = raw
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();

  // Find outermost { }
  const start = cleaned.indexOf('{');
  const end   = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found');

  let jsonStr = cleaned.slice(start, end + 1)
    .replace(/,\s*}/g,  '}')    // trailing comma in object
    .replace(/,\s*]/g,  ']')    // trailing comma in array
    .replace(/\n/g,     ' ')    // newlines inside strings
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' '); // control chars

  return JSON.parse(jsonStr);
}

async function generateContent(topic, attempt = 1) {
  console.log(`🤖 Generating content... (attempt ${attempt})`);

 const prompt = `Write social media posts for: "${topic}"
RULES: respond with ONLY JSON. No explanation. Keep each value under 100 words.

{"youtube":{"title":"short title","description":"short description #hashtag"},"instagram":{"caption":"short caption #hashtag"},"facebook":{"post":"short post with question?"}}`;
  try {
    const raw     = await callOllama(prompt);
    const content = extractJSON(raw);

    // Ensure all platforms exist
    if (!content.youtube)   content.youtube   = { title: topic, description: topic };
    if (!content.instagram) content.instagram = { caption: topic };
    if (!content.facebook)  content.facebook  = { post: topic };

    console.log('✅ Content generated successfully!');
    return content;

  } catch (e) {
    if (attempt < 3) {
      console.log(`⚠️  Attempt ${attempt} failed (${e.message}), retrying...`);
      await new Promise(r => setTimeout(r, 1000));
      return generateContent(topic, attempt + 1);
    }
    throw new Error('AI failed after 3 attempts: ' + e.message);
  }
}

module.exports = { generateContent };