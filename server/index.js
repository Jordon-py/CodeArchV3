/**
 * Server entrypoint for the CodeArchive API.
 *
 * Responsibilities:
 * - Boot Express, parse JSON, wire routers.
 * - Connect to MongoDB via Mongoose for all models.
 * - Centralize error handling and 404 handling.
 *
 * Key exports/variables:
 * - app: The Express application instance (used by tests or other launchers).
 * - PORT: The HTTP port the server listens on (default 3000).
 *
 * How it fits together:
 * - Mongoose connects once on startup and stays alive for request handling.
 * - Routers mounted under /api (e.g., /api/snippets).
 * - Errors funnel to the final error middleware for consistent JSON output.
 */

const express = require('express');                     //----------- Core web framework
const mongoose = require('mongoose');                   // ----------ODM for MongoDB
const dotenv = require('dotenv');                  
const cors = require('cors');

const snippetsRouter = require('./routes/snippetsRouter'); //--------- Router for /api/snippets
const app = express();                         
const PORT = process.env.PORT || 3000;                  
dotenv.config({ path: './.env' });                    


// --------------------------------------------------------------//
// ORIGINS ------------------------------//----------------//
// --------------------------------------------------------------//
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(origin => origin.trim()).filter(origin => origin);
if (allowedOrigins.length > 0) {
  app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }));
}

// ---------------------- Global middleware ----------------------//
app.use(express.json());                        // ------------------ Parse JSON bodies on all routes
app.use(cors());                                // ------------------ Enable CORS for all routes
// --------------------------------------------------------------//





//  -----------------------------------------------------------------------------------//
//---------------- Mongoose connection (once on startup) ----------------//
// --------------------------------------------------------------//

(async () => {
  // Fail fast if DB URI missing; prevents running in a bad config
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required (set it in your environment)');
  }
  await mongoose.connect(process.env.MONGODB_URI);      // Single shared connection
  console.log('MongoDB connected');                     // Basic startup signal for observability
})().catch(err => {
  console.error('Startup error:', err.message);         // Log with a clear prefix
  process.exit(1);                                      // Exit to avoid half-alive server
});



//  --------------------------------------------------------------//
//------------------- API routes -------------------//
// --------------------------------------------------------------//

// Mount API routers  // Rule of thumb: mount routers before 404 and error handlers
app.use('/api/snippets', snippetsRouter);               // Example: GET /api/snippets

// Add more routers here as you create them (e.g., usersRouter)



//  --------------------------------------------------------------//
//---------------- 404 and Error Handlers ----------------//
// --------------------------------------------------------------//
// 404 for unknown API paths
app.use('/api', (_req, res) => {                        // Any /api path not handled above
  res.status(404).json({ error: 'Not Found' });         // Consistent JSON 404
});


// Catches errors from routers and middleware
app.use((err, _req, res, _next) => {
  console.error('Error handler:', err);                 // Keep raw error for logs
  const status = err.status || 500;                     // Default to 500
  res.status(status).json({ error: 'Server Error', detail: err.message });
  // Tip: avoid leaking stack traces to clients in production
});


// --------------------------------------------------------------//
// ---------------------- Launch the server ----------------------//
// --------------------------------------------------------------//

app.listen(PORT, () => {                                // Bind to port
  console.log(`CodeArchive API listening on http://localhost:${PORT}`);
});

module.exports = app;                                   // Export for tests or external launchers
