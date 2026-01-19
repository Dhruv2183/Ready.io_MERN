require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Validate required environment variables in production
const validateEnv = () => {
  const requiredInProduction = ['JWT_SECRET', 'MONGODB_URI'];
  const missing = requiredInProduction.filter(key => !process.env[key]);

  if (isProduction && missing.length > 0) {
    throw new Error(`Missing required environment variables in production: ${missing.join(', ')}`);
  }
};

validateEnv();

// Development-only defaults (never exposed in production)
const devDefaults = {
  jwtSecret: 'dev-only-jwt-secret-not-for-production-use',
  mongoUri: 'mongodb://localhost:27017/synthcollab'
};

module.exports = {
  // Non-sensitive configuration (safe to have defaults)
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  // Sensitive configuration (no fallbacks in production)
  mongoUri: process.env.MONGODB_URI || (isProduction ? undefined : devDefaults.mongoUri),
  jwtSecret: process.env.JWT_SECRET || (isProduction ? undefined : devDefaults.jwtSecret),

  // Optional API key (will be undefined if not set)
  claudeApiKey: process.env.CLAUDE_API_KEY || null,

  // Helper flags
  isProduction,
  isDevelopment: nodeEnv === 'development'
};
