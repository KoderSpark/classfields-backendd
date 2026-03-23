import * as dotenv from 'dotenv';
dotenv.config();

import { v2 as cloudinary } from 'cloudinary';

// Configure cloudinary from CLOUDINARY_URL or individual env vars
if (process.env.CLOUDINARY_URL) {
  // Sanitize and parse CLOUDINARY_URL and log only the detected cloud name (no secrets)
  try {
    let rawUrl = process.env.CLOUDINARY_URL;
    // remove surrounding quotes if present
    if (rawUrl.startsWith('"') && rawUrl.endsWith('"')) rawUrl = rawUrl.slice(1, -1);
    if (rawUrl.startsWith("'") && rawUrl.endsWith("'")) rawUrl = rawUrl.slice(1, -1);

    const m = rawUrl.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
    if (m) {
      const [, api_key, api_secret, cloud_name] = m;
      console.log('Detected CLOUDINARY_URL cloud name:', cloud_name);
      cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    } else {
      console.log('CLOUDINARY_URL present but could not parse cloud name. Raw length:', rawUrl.length);
      // fallback: let SDK read from env, but still set secure
      cloudinary.config({ secure: true });
    }
  } catch (err) {
    console.error('Error parsing CLOUDINARY_URL:', err && err.message ? err.message : err);
    // If parsing fails, still attempt to set secure flag
    cloudinary.config({ secure: true });
  }
} else if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Log non-secret confirmation to help debugging (will show cloud name if configured)
try {
  const cfg = cloudinary.config();
  if (cfg && cfg.cloud_name) {
    console.log('Cloudinary configured for cloud:', cfg.cloud_name);
  } else {
    // If cloud_name isn't set in SDK config, also log presence of individual env vars (non-secret)
    console.log('Cloudinary config loaded but cloud name not detected');
    console.log('Env presence: CLOUDINARY_URL=', !!process.env.CLOUDINARY_URL, 'CLOUDINARY_CLOUD_NAME=', !!process.env.CLOUDINARY_CLOUD_NAME, 'CLOUDINARY_API_KEY=', !!process.env.CLOUDINARY_API_KEY);
  }
} catch (e) {
  // ignore logging errors
}

export const uploadImage = async (req, res, next) => {
  try {
    // Quick guard: ensure Cloudinary credentials are present
    if (!process.env.CLOUDINARY_URL && !(process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET && process.env.CLOUDINARY_CLOUD_NAME)) {
      return res.status(500).json({ error: 'Cloudinary not configured. Please set CLOUDINARY_URL or CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET / CLOUDINARY_CLOUD_NAME in environment.' });
    }
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const streamUpload = (buffer) => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'providers' }, (error, result) => {
          if (result) resolve(result);
          else reject(error);
        });
        stream.end(buffer);
      });
    };

    const result = await streamUpload(req.file.buffer);
    res.json({ url: result.secure_url, raw: result });
  } catch (err) {
    // Log the full error for debugging (do not leak secrets to clients)
    console.error('uploadImage error:', err && err.stack ? err.stack : err);

    // If Cloudinary complained about missing api_key, return a clear message
    const message = err && err.message ? err.message : 'Upload failed';
    if (message.toLowerCase().includes('must supply api_key') || message.toLowerCase().includes('api_key')) {
      return res.status(500).json({ error: 'Cloudinary credentials missing or invalid. Check CLOUDINARY_URL or CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET/CLOUDINARY_CLOUD_NAME.' });
    }

    // Fallback error
    next(err);
  }
};
