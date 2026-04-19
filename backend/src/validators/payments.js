const { z } = require('zod');

const createPaymentSchema = z.object({
  orderId: z.string().regex(/^[a-f0-9]{24}$/i, 'orderId invalide'),
  method: z.enum(['cash', 'mobile_money']),
});

module.exports = { createPaymentSchema };
