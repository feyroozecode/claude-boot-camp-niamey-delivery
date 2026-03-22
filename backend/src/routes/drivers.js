const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const { updateAvailability, getDriverDashboard } = require('../controllers/drivers');

/**
 * @swagger
 * /drivers/availability:
 *   patch:
 *     summary: Toggle disponibilité livreur + mise à jour quartier actuel
 *     tags: [Drivers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isAvailable]
 *             properties:
 *               isAvailable:
 *                 type: boolean
 *               district:
 *                 type: string
 *                 description: Quartier actuel du livreur
 *     responses:
 *       200:
 *         description: Disponibilité mise à jour
 *       403:
 *         description: Compte en attente de validation
 */
router.patch('/availability', verifyToken(['livreur']), asyncHandler(updateAvailability));

/**
 * @swagger
 * /drivers/dashboard:
 *   get:
 *     summary: Dashboard livreur — gains, missions, historique
 *     tags: [Drivers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Données du dashboard
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     gainsJour: { type: number }
 *                     missionsJour: { type: number }
 *                     noteMoyenne: { type: number }
 *                     totalMissions: { type: number }
 *                     isAvailable: { type: boolean }
 *                     district: { type: string }
 *                     historique:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           trajet: { type: string }
 *                           montant: { type: number }
 *                           date: { type: string, format: date-time }
 *                           statut: { type: string }
 */
router.get('/dashboard', verifyToken(['livreur']), asyncHandler(getDriverDashboard));

module.exports = router;
