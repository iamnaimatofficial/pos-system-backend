const PORT = parseInt(process.env.PORT || '3000', 10);

export default () => ({
  // Application
  app: {
    name: process.env.APP_NAME || 'NestJS App',
    env: process.env.NODE_ENV || 'development',
    port: PORT,
    url: process.env.APP_URL || `http://localhost:${PORT}`,
    isProduction: process.env.NODE_ENV === 'production',
    isDevelopment: process.env.NODE_ENV === 'development',
  },

  // Database
  database: {
    url: process.env.DATABASE_URL || 'mongodb://localhost:27017/pos_mvp',
    name: process.env.DATABASE_NAME || 'pos_mvp',
    // Optional advanced settings
    useNewUrlParser: true,
    useUnifiedTopology: true,
  },

  // JWT & Authentication
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'your-secret-key-change-this',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
    refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10),
  },

  // Email
  // email: {
  //   host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  //   port: parseInt(process.env.EMAIL_PORT || '587', 10),
  //   secure: process.env.EMAIL_SECURE === 'true',
  //   auth: {
  //     user: process.env.EMAIL_USER,
  //     pass: process.env.EMAIL_PASS,
  //   },
  //   from: process.env.EMAIL_FROM || 'noreply@example.com',
  // },

  // Rate limiting
  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL || '60', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT || '10', 10),
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    maxFiles: process.env.LOG_MAX_FILES || '14d',
    maxSize: process.env.LOG_MAX_SIZE || '20m',
  },
});
