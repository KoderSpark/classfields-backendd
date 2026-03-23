import * as dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import providersRouter from './routes/providers.js';
import adminRouter from './routes/admin.js';
import uploadsRouter from './routes/uploads.js';
import categoriesRouter from './routes/categories.js';

const app = express();
const PORT = process.env.PORT || 4000;
// configure CORS: allow requests from any origin.
// Using `origin: true` makes the CORS middleware reflect the request origin
// back in the `Access-Control-Allow-Origin` header which allows requests
// from any domain while still permitting credentials (cookies/auth headers).
// NOTE: Allowing any origin has security implications; see README or comment below.
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// We will connect to MongoDB first and only start the server if successful.
async function start() {
  try {
    await connectDB();

  // routes
  app.use('/api/providers', providersRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/uploads', uploadsRouter);

    app.get('/', (req, res) => {
      res.json({ status: 'ok', message: 'Hyderabad Services Backend' });
    });

    // error handler
    app.use((err, req, res, next) => {
      console.error(err);
      res.status(err.status || 500).json({ error: err.message || 'Server error' });
    });

    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server due to DB error:', err.message || err);
    process.exit(1);
  }
}

start();
