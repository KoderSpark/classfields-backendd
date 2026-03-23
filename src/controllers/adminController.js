import Admin from '../models/Admin.js';
import Provider from '../models/Provider.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import xlsx from 'xlsx';

export const registerAdmin = async (req, res, next) => {
  try {
    const { email, password, registrationKey } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const adminExists = await Admin.findOne({ email: email.toLowerCase() });
    const allowOpenRegister = !process.env.ADMIN_REGISTRATION_KEY; // if no key set, allow first admin only

    if (adminExists) {
      return res.status(400).json({ error: 'Admin with this email already exists' });
    }

    if (!allowOpenRegister) {
      // registration key must match
      if (!registrationKey || registrationKey !== process.env.ADMIN_REGISTRATION_KEY) {
        return res.status(403).json({ error: 'Invalid registration key' });
      }
    } else {
      // allow open registration only if there are no admins yet
      const anyAdmin = await Admin.countDocuments();
      if (anyAdmin > 0) {
        return res.status(403).json({ error: 'Registration is closed' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const admin = new Admin({ email: email.toLowerCase(), passwordHash, role: 'admin' });
    await admin.save();

    res.status(201).json({ id: admin._id, email: admin.email, created_at: admin.created_at });
  } catch (err) {
    next(err);
  }
};

export const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: admin._id, role: admin.role, email: admin.email }, process.env.JWT_SECRET || 'secret', {
      expiresIn: '8h',
    });

    res.json({ token });
  } catch (err) {
    next(err);
  }
};

export const getAdmins = async (req, res, next) => {
  try {
    const admins = await Admin.find({}, { passwordHash: 0 }).sort({ created_at: -1 });
    res.json(admins);
  } catch (err) {
    next(err);
  }
};

export const getAdminStats = async (req, res, next) => {
  try {
    const totalProviders = await Provider.countDocuments();
    const approvedProviders = await Provider.countDocuments({ status: 'approved' });
    const pendingProviders = await Provider.countDocuments({ status: 'pending' });
    const rejectedProviders = await Provider.countDocuments({ status: 'rejected' });

    res.json({
      total: totalProviders,
      approved: approvedProviders,
      pending: pendingProviders,
      rejected: rejectedProviders
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminProviders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    
    const query = {};
    if (search) {
      query.$or = [
        { business_name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { contact_number: { $regex: search, $options: 'i' } }
      ];
    }
    
    const total = await Provider.countDocuments(query);
    const providers = await Provider.find(query)
      .select('-passwordHash')
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
      
    res.json({
      providers,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

export const updateAdminProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // Check if updating email causes duplicate
    if (updates.email) {
      const existing = await Provider.findOne({ email: updates.email, _id: { $ne: id } });
      if (existing) {
        return res.status(400).json({ error: 'Email already in use by another provider' });
      }
    }
    
    const provider = await Provider.findByIdAndUpdate(id, updates, { new: true }).select('-passwordHash');
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    
    res.json(provider);
  } catch (err) {
    next(err);
  }
};

export const deleteAdminProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    const provider = await Provider.findByIdAndDelete(id);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    res.json({ message: 'Provider successfully deleted' });
  } catch (err) {
    next(err);
  }
};

export const getAdminAnalytics = async (req, res, next) => {
  try {
    const categoryDistribution = await Provider.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    
    // Format output for easier charting later
    const chartData = categoryDistribution.map(item => ({
      label: item._id || 'Uncategorized',
      value: item.count
    }));
    
    res.json({
      categories: chartData
    });
  } catch (err) {
    next(err);
  }
};

export const bulkUploadProviders = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse the Excel file from buffer
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    if (!data || data.length === 0) {
      return res.status(400).json({ error: 'Excel file is empty or invalid' });
    }

    const providersToInsert = [];
    const errors = [];

    // Pre-hash password since all uploaded providers get a default password
    const salt = await bcrypt.genSalt(10);
    const defaultPasswordHash = await bcrypt.hash('password123', salt);

    for (let i = 0; i < data.length; i++) {
      const rawRow = data[i];
      const rowNum = i + 2; // +1 for 0-index, +1 for header row

      // Normalize row keys to remove leading/trailing spaces from headers
      const row = {};
      for (const key in rawRow) {
        if (Object.prototype.hasOwnProperty.call(rawRow, key)) {
          row[key.trim()] = rawRow[key];
        }
      }

      // Extract fields matching the expected Excel format
      // Note: we just pull from whatever headers match our exact desired casing
      const name = row['Name']?.toString().trim();
      const address = row['Address']?.toString().trim();
      const emailRaw = row['Email']?.toString().trim().toLowerCase();
      const category = row['Category']?.toString().trim();
      const city = row['City']?.toString().trim();
      
      const mobile = row['Mobile Number']?.toString().trim() || row['Mobile']?.toString().trim();
      const subCategory = row['Sub Category']?.toString().trim();
      const subAddress = row['Sub Address']?.toString().trim();
      const companyName = row['Company Name']?.toString().trim();

      // Validate mandatory fields: Name, Address, Category, City (Email is now optional)
      if (!name || !address || !category || !city) {
        let missing = [];
        if (!name) missing.push('Name');
        if (!address) missing.push('Address');
        if (!category) missing.push('Category');
        if (!city) missing.push('City');
        errors.push(`Row ${rowNum}: Missing mandatory fields (${missing.join(', ')})`);
        continue; // Skip this row
      }

      let email = emailRaw;
      // Check for valid email format roughly (if provided)
      if (email) {
        const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
        if (!emailRegex.test(email)) {
          errors.push(`Row ${rowNum}: Invalid email format (${email}), treating as blank.`);
          email = ''; // clear it, maybe let it be inserted without email or generate a fake one.
        }
      }

      // If email is missing or was invalid, generate a unique placeholder to avoid MongoDB E11000 duplicate key error on null emails
      if (!email) {
        email = `provider_${Date.now()}_${rowNum}_${Math.floor(Math.random() * 10000)}@placeholder.com`;
      }

      // Map to Provider schema
      // companyName falls back to name if empty
      const business_name = companyName || name;
      // Database requires contact_number, but excel has it optional
      const contact_number = mobile || 'N/A';
      
      providersToInsert.push({
        business_name,
        contact_number,
        email, // Set unique email placeholder if missed

        category,
        subcategory: subCategory || '',
        city,
        subcity: subAddress || '',
        description: address,
        status: 'approved',
        passwordHash: defaultPasswordHash,
        name,
        contact: contact_number,
        location: address
      });
    }

    if (providersToInsert.length === 0) {
      return res.status(400).json({ error: 'No valid providers found in file', details: errors });
    }

    // Determine emails to check for duplicates (only for those that HAVE emails)
    const emailsToInsert = providersToInsert.map(p => p.email).filter(e => !!e);
    let existingEmails = [];
    if (emailsToInsert.length > 0) {
      const existingProviders = await Provider.find({ email: { $in: emailsToInsert } });
      existingEmails = existingProviders.map(p => p.email);
    }

    // Filter out duplicates based on email (if they have one)
    const seenEmails = new Set();
    const finalProviders = providersToInsert.filter(p => {
      if (p.email) {
        if (existingEmails.includes(p.email)) {
          errors.push(`Email already exists in database, skipping: ${p.email}`);
          return false;
        }
        if (seenEmails.has(p.email)) {
          errors.push(`Duplicate email found within the Excel file itself, skipping: ${p.email}`);
          return false;
        }
        seenEmails.add(p.email);
      }
      return true;
    });

    if (finalProviders.length === 0) {
      return res.status(400).json({ error: 'All providers in file already exist or failed validation', details: errors });
    }

    // Perform bulk insert
    await Provider.insertMany(finalProviders);

    res.status(200).json({ 
      message: `Successfully uploaded ${finalProviders.length} providers`,
      errors: errors.length > 0 ? errors : undefined,
      insertedCount: finalProviders.length
    });

  } catch (err) {
    console.error('Bulk upload error:', err);
    res.status(500).json({ error: 'Server error during bulk upload' });
  }
};
