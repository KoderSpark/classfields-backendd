import express from 'express';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { registerAdmin, loginAdmin, getAdmins, bulkUploadProviders, getAdminStats, getAdminProviders, updateAdminProvider, deleteAdminProvider, getAdminAnalytics } from '../controllers/adminController.js';
import Admin from '../models/Admin.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/register', registerAdmin);
router.post('/login', loginAdmin);

// optional: list admins (protected)
router.get('/', async (req, res, next) => {
  try {
    const admins = await Admin.find({}, { passwordHash: 0 }).sort({ created_at: -1 });
    res.json(admins);
  } catch (err) {
    next(err);
  }
});

// get stats
router.get('/stats', (req, res, next) => adminAuth(req, res, next), getAdminStats);

// get analytics
router.get('/analytics', (req, res, next) => adminAuth(req, res, next), getAdminAnalytics);

// provider management routes
router.get('/providers', (req, res, next) => adminAuth(req, res, next), getAdminProviders);
router.put('/providers/:id', (req, res, next) => adminAuth(req, res, next), updateAdminProvider);
router.delete('/providers/:id', (req, res, next) => adminAuth(req, res, next), deleteAdminProvider);

// bulk upload providers
router.post('/providers/bulk', (req, res, next) => adminAuth(req, res, next), upload.single('file'), bulkUploadProviders);

// middleware for protecting admin routes
export const adminAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    if (payload.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    req.admin = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const providerAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    if (payload.role !== 'provider') return res.status(403).json({ error: 'Forbidden' });
    // attach provider info
    req.provider = { id: payload.id, email: payload.email };
    next();
  } catch (err) {
    console.error('providerAuth JWT error:', err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export default router;
