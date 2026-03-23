import express from 'express';
import {
  createProvider,
  listProviders,
  getProvider,
  updateStatus,
  loginProvider,
  getMe,
  updateMe,
  initClaimBusiness,
  verifyClaimBusinessOTP,
  setClaimBusinessPassword,
} from '../controllers/providerController.js';

import { adminAuth } from './admin.js';

import { providerAuth } from './admin.js';

const router = express.Router();

// Public: create a provider registration
router.post('/', createProvider);

// Provider login
router.post('/login', loginProvider);

// Claim Business routes
router.post('/claim/init', initClaimBusiness);
router.post('/claim/verify', verifyClaimBusinessOTP);
router.post('/claim/password', setClaimBusinessPassword);

// Provider: get own profile
router.get('/me', providerAuth, getMe);

// Provider: update own profile
router.patch('/me', providerAuth, updateMe);

// Public: list providers, accepts ?status=approved etc.
router.get('/', listProviders);

// Public: get a single provider
router.get('/:id', getProvider);

// Protected: update status (admin)
router.patch('/:id/status', adminAuth, updateStatus);

export default router;
