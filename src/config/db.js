import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    // Throw so caller can handle start-up failure explicitly
    throw new Error('MONGODB_URI not set in environment');
  }

  // Safe logging logic to obscure password
  const scheme = uri.startsWith('mongodb+srv') ? 'mongodb+srv' : 'mongodb';
  const safeUri = uri.includes('@') ? `${scheme}://***:***@${uri.split('@')[1]}` : uri;
  console.log(`[MongoDB] Attempting to connect to URI: ${safeUri}`);

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[MongoDB] Connected Successfully! Host: ${conn.connection.host}`);
  } catch (err) {
    console.error('[MongoDB] Failed to connect to MongoDB', err);
    // rethrow so caller can exit
    throw err;
  }
};
