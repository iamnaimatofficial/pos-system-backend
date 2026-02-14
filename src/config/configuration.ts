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
});
