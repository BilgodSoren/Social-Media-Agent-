const fs   = require('fs');
const path = require('path');

const LOG_FILE = path.join(__dirname, '../logs/posts.json');

// Create logs directory if it doesn't exist
function ensureLogDir() {
  const dir = path.dirname(LOG_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/**
 * Log a post result to posts.json
 */
async function logResult({ topic, content, results }) {
  ensureLogDir();

  let logs = [];
  if (fs.existsSync(LOG_FILE)) {
    try { logs = JSON.parse(fs.readFileSync(LOG_FILE)); } catch {}
  }

  const entry = {
    id:        Date.now(),
    timestamp: new Date().toISOString(),
    topic,
    content,
    results,
  };

  logs.unshift(entry);               // newest first
  logs = logs.slice(0, 500);         // keep last 500 entries

  fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
  console.log(`📋 Logged to ${LOG_FILE}`);
}

/**
 * Read all logs
 */
function readLogs() {
  ensureLogDir();
  if (!fs.existsSync(LOG_FILE)) return [];
  return JSON.parse(fs.readFileSync(LOG_FILE));
}

module.exports = { logResult, readLogs };
