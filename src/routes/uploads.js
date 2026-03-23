import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { uploadImage } from '../controllers/uploadController.js';

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

// POST /api/uploads/image  -> form-data file field 'file'
router.post('/image', upload.single('file'), uploadImage);

// GET /api/uploads/status -> debug endpoint that reports whether .env is visible and which env vars are present (booleans only)
router.get('/status', (req, res) => {
	try {
		const cwd = process.cwd();
		const envFilePath = path.join(cwd, '.env');
		const envFileExists = fs.existsSync(envFilePath);

		return res.json({
			cwd,
			envFileExists,
			envPresence: {
				CLOUDINARY_URL: !!process.env.CLOUDINARY_URL,
				CLOUDINARY_CLOUD_NAME: !!process.env.CLOUDINARY_CLOUD_NAME,
				CLOUDINARY_API_KEY: !!process.env.CLOUDINARY_API_KEY,
			},
			note: 'This endpoint returns booleans only. Do NOT share secrets.'
		});
	} catch (err) {
		return res.status(500).json({ error: 'Failed to read env status', detail: err?.message });
	}
});

export default router;
