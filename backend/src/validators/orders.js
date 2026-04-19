const { z } = require('zod');

const phone = z.string().regex(/^\+227\d{8}$/, 'Téléphone invalide (format: +227XXXXXXXX)');
const district = z.string().trim().min(1).max(60);
const timeSlot = z.enum(['8h-10h', '10h-12h', '14h-16h', '16h-18h']);

const createOrderSchema = z.object({
  description: z.string().trim().min(1).max(200),
  fromDistrict: district,
  toDistrict: district,
  fromAddress: z.string().trim().max(200).optional(),
  toAddress: z.string().trim().max(200).optional(),
  recipientPhone: phone,
  timeSlot,
}).refine(d => d.fromDistrict !== d.toDistrict, {
  message: 'Les quartiers de départ et d\'arrivée doivent être différents',
  path: ['toDistrict'],
});

const respondSchema = z.object({
  accepted: z.boolean(),
});

const updateStatusSchema = z.object({
  status: z.enum(['picked']),
});

const confirmSchema = z.object({
  code: z.string().regex(/^\d{4}$/, 'Code doit faire 4 chiffres'),
});

const reportSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

module.exports = {
  createOrderSchema,
  respondSchema,
  updateStatusSchema,
  confirmSchema,
  reportSchema,
};
