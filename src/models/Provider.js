import mongoose from 'mongoose';

const ProviderSchema = new mongoose.Schema(
  {
    // Frontend-friendly field names
    business_name: { type: String, required: true, trim: true },
    contact_number: { type: String, required: true, trim: true },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email'],
      sparse: true // allow null/undefined without tripping unique constraints if added later
    },
    category: { type: String, required: true, trim: true },
    subcategory: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    subcity: { type: String, trim: true },
    description: { type: String, required: true, trim: true },
    profile_image_url: { type: String, trim: true },
    // optional password for provider account (hashed)
    passwordHash: {
      type: String,
      required: true,
      minlength: [6, 'Password must be at least 6 characters long']
    },
    claimOTP: { type: String },
    claimOTPExpiry: { type: Date },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    // legacy/backwards-compatible fields
    name: { type: String },
    contact: { type: String },
    location: { type: String },
    image_url: { type: String },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Add indexes for better performance
ProviderSchema.index({ email: 1 }, { unique: true, sparse: true });
ProviderSchema.index({ category: 1 });
ProviderSchema.index({ city: 1 });
ProviderSchema.index({ status: 1 });
ProviderSchema.index({ created_at: -1 });

// Text index to speed up the Browse page text searches
ProviderSchema.index({ business_name: 'text', description: 'text' });

const Provider = mongoose.models.Provider || mongoose.model('Provider', ProviderSchema);
export default Provider;
