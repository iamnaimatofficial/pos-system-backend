const PORT = parseInt(process.env.PORT || '3000', 10);

const decodeKey = (key?: string) =>
  key ? Buffer.from(key, 'base64').toString('utf-8') : undefined;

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

  // ======================
  // JWT & Authentication
  // ======================
  jwt: {
    // const alg: 'RS256' | 'HS256' = 'RS256';
    algorithm: process.env.JWT_ALGORITHM || 'RS256',

    issuer: process.env.JWT_ISSUER || 'pos-app',
    audience: process.env.JWT_AUDIENCE || 'pos-app-users',

    accessExp: process.env.JWT_ACCESS_EXPIRATION || '1h',
    refreshExp: process.env.JWT_REFRESH_EXPIRATION || '30d',

    privateKey: decodeKey(process.env.JWT_PRIVATE_KEY_BASE64),
    publicKey: decodeKey(process.env.JWT_PUBLIC_KEY_BASE64),

    refresh: {
      rotate: process.env.REFRESH_TOKEN_ROTATE === 'true',
      length: Number(process.env.REFRESH_TOKEN_LENGTH) || 64,
    },
  },

  // ======================
  // Security
  // ======================
  security: {
    saltRounds: Number(process.env.SALT_ROUNDS) || 3,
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
