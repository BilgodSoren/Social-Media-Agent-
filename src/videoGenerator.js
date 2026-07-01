require('dotenv').config();
const { execSync } = require('child_process');
const fs           = require('fs');
const path         = require('path');

const VIDEO_DIR = path.join(__dirname, '../media/videos');
if (!fs.existsSync(VIDEO_DIR)) fs.mkdirSync(VIDEO_DIR, { recursive: true });

/**
 * Check FFmpeg is installed
 */
function checkFFmpeg() {
  try {
    execSync('ffmpeg -version', { stdio: 'pipe' });
    return true;
  } catch {
    throw new Error('FFmpeg not found! Install from https://ffmpeg.org/download.html and add to PATH');
  }
}

/**
 * Clean text for FFmpeg drawtext filter
 */
function cleanText(text, maxLen = 45) {
  return (text || '')
    .replace(/['"\\[\]{}()|<>]/g, ' ')
    .replace(/:/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, maxLen);
}

/**
 * Word-wrap text into lines of maxChars
 */
function wrapText(text, maxChars = 40) {
  const words = text.split(' ');
  const lines = [];
  let   line  = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars) {
      if (line) lines.push(line.trim());
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line) lines.push(line.trim());
  return lines.slice(0, 4); // max 4 lines
}

/**
 * Generate a professional cinematic video from an image
 * Effects: Ken Burns zoom, fade in/out, text overlay, color grade
 *
 * @param {object} options
 * @param {string} options.imagePath  - path to source image
 * @param {string} options.title      - main title text
 * @param {string} options.subtitle   - subtitle / description
 * @param {number} options.duration   - video duration in seconds (default 10)
 */
async function generateVideo({ imagePath, title, subtitle = '', duration = 10 }) {
  console.log('\n🎥 Generating cinematic video...');
  checkFFmpeg();

  if (!fs.existsSync(imagePath)) {
    throw new Error('Image not found: ' + imagePath);
  }

  const outputFile  = path.join(VIDEO_DIR, `video_${Date.now()}.mp4`);
  const cleanTitle  = cleanText(title,    40);
  const cleanSub    = cleanText(subtitle, 55);
  const dur         = duration;
  const fps         = 30;
  const totalFrames = dur * fps;

  // ── Video filter chain ───────────────────────────────
  // 1. Scale to 1080x1080
  // 2. Ken Burns effect (slow zoom in from 1.0x to 1.08x)
  // 3. Cinematic color grade (slight warmth + contrast)
  // 4. Vignette effect
  // 5. Fade in (first 0.5s) + Fade out (last 0.5s)
  // 6. Title text overlay with shadow
  // 7. Subtitle text overlay

  const titleLines = wrapText(cleanTitle, 28);
  const titleY     = subtitle ? 820 : 870;

  // Build drawtext filters for each title line
  let textFilters = '';

  titleLines.forEach((line, i) => {
    const y = titleY + (i * 55);
    textFilters += `,drawtext=text='${line}':fontcolor=white:fontsize=46:fontweight=bold:shadowcolor=black@0.9:shadowx=3:shadowy=3:x=(w-text_w)/2:y=${y}:enable='between(t,0.3,${dur})'`;
  });

  // Subtitle line
  if (cleanSub) {
    const subY = titleY + (titleLines.length * 55) + 10;
    textFilters += `,drawtext=text='${cleanSub}':fontcolor=white@0.85:fontsize=28:shadowcolor=black@0.8:shadowx=2:shadowy=2:x=(w-text_w)/2:y=${subY}:enable='between(t,0.5,${dur})'`;
  }

  // Dark gradient bar behind text (bottom of frame)
  const gradientFilter = `,drawbox=x=0:y=780:w=iw:h=ih-780:color=black@0.55:t=fill`;

  // Full filter chain
  const filterComplex = [
    // Scale + Ken Burns zoom
    `[0:v]scale=1200:1200,`,
    `zoompan=z='min(zoom+0.0008,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1080x1080:fps=${fps}`,
    // Color grade: slight warmth
    `,eq=contrast=1.08:brightness=0.02:saturation=1.15:gamma_r=1.04:gamma_b=0.97`,
    // Vignette
    `,vignette=PI/4`,
    // Fade in + out
    `,fade=t=in:st=0:d=0.5,fade=t=out:st=${dur - 0.5}:d=0.5`,
    // Gradient bar + text
    gradientFilter,
    textFilters,
    `[v]`,
  ].join('');

  const cmd = [
    `ffmpeg`,
    `-loop 1`,
    `-i "${imagePath}"`,
    `-filter_complex "${filterComplex}"`,
    `-map "[v]"`,
    `-t ${dur}`,
    `-c:v libx264`,
    `-preset fast`,
    `-crf 18`,
    `-pix_fmt yuv420p`,
    `-movflags +faststart`,
    `"${outputFile}"`,
    `-y`,
  ].join(' ');

  console.log('   Running FFmpeg (this takes ~20 seconds)...');

  try {
    execSync(cmd, { stdio: 'pipe' });
  } catch (err) {
    const stderr = err.stderr?.toString() || err.message;
    throw new Error('FFmpeg failed: ' + stderr.slice(-300));
  }

  const stats  = fs.statSync(outputFile);
  const sizeMB = (stats.size / 1024 / 1024).toFixed(2);

  console.log(`✅ Video created! (${sizeMB} MB)`);
  console.log('   Path:', outputFile);

  return {
    filepath: outputFile,
    filename: path.basename(outputFile),
    duration: dur,
    sizeMB,
  };
}

module.exports = { generateVideo };