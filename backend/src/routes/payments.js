const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const { uploadReceipt } = require('../middleware/upload');
const { createPayment, getMobileMoneyNumber } = require('../controllers/payments');

/**
 * @swagger
 * /payments/mobile-number:
 *   get:
 *     summary: Numéro mobile money pour les dépôts
 *     tags: [Payments]
 *     responses:
 *       200:
 *         description: Numéro de dépôt de la plateforme
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 number: { type: string, example: "+22790000000" }
 */
router.get('/mobile-number', asyncHandler(getMobileMoneyNumber));

/**
 * @swagger
 * /payments:
 *   post:
 *     summary: Enregistrer un paiement
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [orderId, method]
 *             properties:
 *               orderId:
 *                 type: string
 *               method:
 *                 type: string
 *                 enum: [cash, mobile_money]
 *               receipt:
 *                 type: string
 *                 format: binary
 *                 description: Capture d'écran du reçu (mobile_money uniquement, JPG/PNG max 5MB)
 *     responses:
 *       201:
 *         description: Paiement enregistré
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   $ref: '#/components/schemas/Payment'
 *       400:
 *         description: Données invalides ou reçu manquant
 */
router.post('/', verifyToken(['client']), uploadReceipt.single('receipt'), asyncHandler(createPayment));

module.exports = router;
