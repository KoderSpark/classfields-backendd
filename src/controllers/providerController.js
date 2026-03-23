import Provider from '../models/Provider.js';
import { sendWelcomeEmail, sendClaimEmail } from '../utils/email.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export const createProvider = async (req, res, next) => {
  try {
    const data = req.body;

    // Validate required fields
    const requiredFields = ['business_name', 'contact_number', 'email', 'password', 'category', 'city', 'description'];
    for (const field of requiredFields) {
      if (!data[field]) {
        return res.status(400).json({ error: `${field.replace('_', ' ')} is required` });
      }
    }

    // Validate email format
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(data.email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    // Validate password length
    if (data.password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // if password provided, hash it
    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      data.passwordHash = await bcrypt.hash(data.password, salt);
      delete data.password;
    }

    const provider = new Provider(data);
    await provider.save();

    // Send welcome email
    try {
      await sendWelcomeEmail(provider.email, provider.business_name);
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
      // Continue with registration even if email fails
    }

    // do not return passwordHash
    const obj = provider.toObject();
    delete obj.passwordHash;
    res.status(201).json(obj);
  } catch (err) {
    // Handle duplicate email error
    if (err.code === 11000 && err.keyPattern?.email) {
      return res.status(400).json({ error: 'Email address is already registered' });
    }

    // Handle validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }

    next(err);
  }
};

export const listProviders = async (req, res, next) => {
  try {
    const { status, limit, recent, category, subcategory, city, search, page } = req.query;
    const q = {};
    if (status) q.status = status;
    if (category) q.category = category;
    if (subcategory) q.subcategory = subcategory;
    if (city) q.city = city;

    // build base query
    let query = Provider.find(q).sort({ created_at: -1 });

    if (search) {
      const re = new RegExp(String(search), 'i');
      query = Provider.find({
        ...q,
        $or: [{ business_name: re }, { description: re }],
      }).sort({ created_at: -1 });
    }

    // Clone the query conditions to count total items before applying pagination
    const totalCount = await Provider.countDocuments(query.getQuery());
    
    // Default pagination settings if not explicitly asked for un-paginated
    let parsedLimit = 20; // Default items per page
    if (limit) parsedLimit = parseInt(limit, 10);
    else if (recent) parsedLimit = parseInt(recent, 10);
    
    const parsedPage = parseInt(page, 10) || 1;
    const skip = (parsedPage - 1) * parsedLimit;

    // Apply pagination
    query = query.skip(skip).limit(parsedLimit);

    const providers = await query.exec();
    
    res.json({
      providers,
      totalCount,
      currentPage: parsedPage,
      totalPages: Math.ceil(totalCount / parsedLimit)
    });
  } catch (err) {
    next(err);
  }
};

export const getProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    const provider = await Provider.findById(id);
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    const obj = provider.toObject();
    delete obj.passwordHash;
    res.json(obj);
  } catch (err) {
    next(err);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    // Debug log to help trace admin actions
    console.log('updateStatus called by admin:', req.admin ? req.admin.email || req.admin.id : 'unknown', 'target id:', id, 'status:', status);
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const provider = await Provider.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    const obj = provider.toObject();
    delete obj.passwordHash;
    res.json(obj);
  } catch (err) {
    next(err);
  }
};

export const loginProvider = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    // Use case-insensitive regex search for email since createProvider doesn't lowercase
    const provider = await Provider.findOne({ email: { $regex: new RegExp(`^${email}$`, 'i') } });
    if (!provider || !provider.passwordHash) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, provider.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: provider._id, role: 'provider', email: provider.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '8h' });
    res.json({ token });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const providerId = req.provider?.id || req.provider?._id || req.userId || req.admin?.id;
    const provider = await Provider.findById(req.provider?.id || req.userId || req.params.id || req.providerId);
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    const obj = provider.toObject();
    delete obj.passwordHash;
    res.json(obj);
  } catch (err) {
    next(err);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const providerId = req.provider?.id || req.userId;
    if (!providerId) return res.status(401).json({ error: 'Unauthorized' });

    // Accept both legacy and frontend-friendly field names and map them to model fields
    const allowedFields = [
      'business_name', 'contact_number', 'email', 'category', 'subcategory', 'city', 'subcity', 'description', 'profile_image_url',
      // legacy fields
      'name', 'contact', 'location', 'image_url',
      // password
      'password'
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        // map legacy names to current fields
        if (key === 'name') updates.business_name = req.body[key];
        else if (key === 'contact') updates.contact_number = req.body[key];
        else if (key === 'location') {
          // do not overwrite city/subcity unless provided separately; store in location field
          updates.location = req.body[key];
        } else if (key === 'image_url') updates.profile_image_url = req.body[key];
        else updates[key] = req.body[key];
      }
    }

    if (updates.password) {
      const salt = await bcrypt.genSalt(10);
      updates.passwordHash = await bcrypt.hash(updates.password, salt);
      delete updates.password;
    }

    // Ensure we don't accidentally set protected fields
    delete updates.status;
    delete updates._id;

    const provider = await Provider.findByIdAndUpdate(providerId, updates, { new: true });
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    const obj = provider.toObject();
    delete obj.passwordHash;
    res.json(obj);
  } catch (err) {
    next(err);
  }
};

export const initClaimBusiness = async (req, res, next) => {
  try {
    const { business_name, name, email } = req.body;
    if (!business_name || !name || !email) {
      return res.status(400).json({ error: 'Business name, your name, and email are required.' });
    }

    const provider = await Provider.findOne({ business_name: { $regex: new RegExp(`^${business_name.trim()}$`, 'i') } });
    if (!provider) {
      return res.status(404).json({ error: 'Business not found in our directory. Please check the exact name.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    provider.claimOTP = otp;
    provider.claimOTPExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    
    // Update contact email/name for claiming
    provider.email = email.toLowerCase().trim();
    provider.name = name.trim();
    await provider.save();

    console.log(`\n============================\n[TESTING] OTP for ${provider.email} is: ${otp}\n============================\n`);

    await sendClaimEmail(provider.email, provider.business_name, otp);

    res.json({ message: 'OTP sent successfully to your email.' });
  } catch (err) {
    next(err);
  }
};

export const verifyClaimBusinessOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required.' });

    const provider = await Provider.findOne({ 
      email: email.toLowerCase().trim(),
      claimOTP: otp,
      claimOTPExpiry: { $gt: new Date() }
    });

    if (!provider) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    res.json({ message: 'OTP verified successfully.' });
  } catch (err) {
    next(err);
  }
};

export const setClaimBusinessPassword = async (req, res, next) => {
  try {
    const { email, otp, password } = req.body;
    if (!email || !otp || !password) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required.' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const provider = await Provider.findOne({ 
      email: email.toLowerCase().trim(),
      claimOTP: otp,
      claimOTPExpiry: { $gt: new Date() }
    });

    if (!provider) {
      return res.status(400).json({ error: 'Invalid or expired OTP. Please restart the claim process.' });
    }

    const salt = await bcrypt.genSalt(10);
    provider.passwordHash = await bcrypt.hash(password, salt);
    provider.claimOTP = undefined;
    provider.claimOTPExpiry = undefined;
    
    // Status can optionally become approved automatically if claimed, but let's keep it what it is unless it's pending.
    if (provider.status === 'pending') {
        provider.status = 'approved';
    }
    
    await provider.save();

    const token = jwt.sign({ id: provider._id, role: 'provider', email: provider.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '8h' });

    res.json({ message: 'Password set successfully.', token });
  } catch (err) {
    next(err);
  }
};
