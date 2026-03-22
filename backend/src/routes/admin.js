const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const { getPendingDrivers, validateDriver, getPendingPayments, validatePayment } = require('../controllers/admin');

/**
 * @swagger
 * /admin/drivers/pending:
 *   get:
 *     summary: Liste des livreurs en attente de validation
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des livreurs pendants
 *       403:
 *         description: Accès admin requis
 */
router.get('/drivers/pending', verifyToken(['admin']), asyncHandler(getPendingDrivers));

/**
 * @swagger
 * /admin/drivers/{id}/validate:
 *   patch:
 *     summary: Approuver ou rejeter un livreur
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [approve, reject]
 *     responses:
 *       200:
 *         description: Livreur validé ou rejeté
 */
router.patch('/drivers/:id/validate', verifyToken(['admin']), asyncHandler(validateDriver));

/**
 * @swagger
 * /admin/payments/pending:
 *   get:
 *     summary: Liste des reçus mobile money en attente de validation
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Reçus en attente
 */
router.get('/payments/pending', verifyToken(['admin']), asyncHandler(getPendingPayments));

/**
 * @swagger
 * /admin/payments/{id}/validate:
 *   patch:
 *     summary: Confirmer un paiement mobile money
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paiement confirmé
 */
router.patch('/payments/:id/validate', verifyToken(['admin']), asyncHandler(validatePayment));

module.exports = router;
