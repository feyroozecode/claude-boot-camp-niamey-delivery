const { z } = require('zod');

const phone = z.string().regex(/^\+227\d{8}$/, 'Numéro invalide (format: +227XXXXXXXX)');

const sendOtpSchema = z.object({
  phone,
});

const verifyOtpSchema = z.object({
  phone,
  code: z.string().regex(/^\d{4}$/, 'Code OTP doit faire 4 chiffres'),
  name: z.string().trim().min(1).max(100).optional(),
});

const registerDriverSchema = z.object({
  name: z.string().trim().min(1).max(100),
  district: z.string().trim().min(1).max(60),
  vehicleType: z.enum(['moto', 'velo', 'voiture']),
});

const updateFcmTokenSchema = z.object({
  fcmToken: z.string().min(10).max(500),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

module.exports = {
  sendOtpSchema,
  verifyOtpSchema,
  registerDriverSchema,
  updateFcmTokenSchema,
  updateProfileSchema,
};
