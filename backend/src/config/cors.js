const cors = require('cors');

const buildCors = () => {
  const raw = process.env.CORS_ORIGINS || '';
  const allowlist = raw.split(',').map(s => s.trim()).filter(Boolean);
  const isDev = process.env.NODE_ENV !== 'production';

  const isAllowed = (origin) => {
    if (!origin) return true; // Allow curl, server-to-server, same-origin
    if (allowlist.includes(origin)) return true;
    if (isDev && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
    return false;
  };

  return cors({
    origin: (origin, cb) => {
      if (isAllowed(origin)) cb(null, true);
      else cb(new Error(`CORS: origine non autorisée (${origin})`));
    },
    credentials: true,
  });
};

module.exports = { buildCors };
