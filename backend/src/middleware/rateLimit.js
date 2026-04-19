const rateLimit = require('express-rate-limit');

const isTest = () => process.env.NODE_ENV === 'test';

const jsonMessage = { success: false, message: 'Trop de requêtes. Réessayez dans une minute.' };

const otpLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  keyGenerator: (req) => `${req.ip}:${req.body?.phone || ''}`,
  handler: (req, res) => res.status(429).json(jsonMessage),
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  handler: (req, res) => res.status(429).json(jsonMessage),
});

module.exports = { otpLimiter, writeLimiter };
