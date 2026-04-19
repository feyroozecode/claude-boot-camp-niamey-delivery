const crypto = require('crypto');
const IdempotencyKey = require('../models/IdempotencyKey');

const KEY_REGEX = /^[a-zA-Z0-9-]{8,100}$/;

const hashBody = (body) => {
  try {
    return crypto.createHash('sha256').update(JSON.stringify(body || {})).digest('hex');
  } catch {
    return '';
  }
};

const idempotency = async (req, res, next) => {
  // Skip multipart bodies — file uploads cannot be safely replayed from cached response
  if (req.is('multipart/*')) return next();

  const key = req.header('Idempotency-Key');
  if (!key) {
    return res.status(400).json({ success: false, message: 'Header Idempotency-Key requis' });
  }
  if (!KEY_REGEX.test(key)) {
    return res.status(400).json({ success: false, message: 'Idempotency-Key invalide (8-100 car. alphanum + tiret)' });
  }

  const requestHash = hashBody(req.body);
  const existing = await IdempotencyKey.findOne({ key });

  if (existing) {
    if (existing.requestHash !== requestHash) {
      return res.status(409).json({ success: false, message: 'Idempotency-Key déjà utilisée avec un corps différent' });
    }
    return res.status(existing.statusCode).json(existing.responseBody);
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    const statusCode = res.statusCode || 200;
    if (statusCode >= 200 && statusCode < 300) {
      IdempotencyKey.create({
        key,
        userId: req.user?._id,
        method: req.method,
        path: req.originalUrl,
        requestHash,
        statusCode,
        responseBody: body,
      }).catch(() => { /* race/duplicate: ignore — next request will hit existing */ });
    }
    return originalJson(body);
  };

  next();
};

module.exports = { idempotency };
