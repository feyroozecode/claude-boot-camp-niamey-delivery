const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const {
  createOrder, assignOrder, getMyOrders, getOrder,
  updateOrderStatus, respondToMission, confirmDelivery,
  cancelOrder, reportProblem,
} = require('../controllers/orders');

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Créer une commande de livraison
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [description, fromDistrict, toDistrict, recipientPhone, timeSlot]
 *             properties:
 *               description:
 *                 type: string
 *                 maxLength: 200
 *                 example: "4 terminaux Starlink"
 *               fromDistrict:
 *                 type: string
 *                 example: "Yantala"
 *               toDistrict:
 *                 type: string
 *                 example: "Bassora"
 *               fromAddress:
 *                 type: string
 *                 example: "Rue 12, maison rouge"
 *               toAddress:
 *                 type: string
 *               recipientPhone:
 *                 type: string
 *                 example: "+22796111111"
 *               timeSlot:
 *                 type: string
 *                 enum: [8h-10h, 10h-12h, 14h-16h, 16h-18h]
 *     responses:
 *       201:
 *         description: Commande créée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 */
router.post('/', verifyToken(['client']), asyncHandler(createOrder));

/**
 * @swagger
 * /orders/my:
 *   get:
 *     summary: Mes commandes (client) ou mes missions (livreur)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des commandes/missions
 */
router.get('/my', verifyToken(), asyncHandler(getMyOrders));

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Détail d'une commande
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Détail de la commande
 *       403:
 *         description: Accès interdit
 *       404:
 *         description: Commande introuvable
 */
router.get('/:id', verifyToken(), asyncHandler(getOrder));

/**
 * @swagger
 * /orders/{id}/assign:
 *   post:
 *     summary: Lancer la recherche d'un livreur (non-bloquant)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Recherche lancée en arrière-plan
 */
router.post('/:id/assign', verifyToken(['client']), asyncHandler(assignOrder));

/**
 * @swagger
 * /orders/{id}/respond:
 *   post:
 *     summary: Livreur accepte ou refuse une mission (dans les 60s)
 *     tags: [Orders]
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
 *             required: [accepted]
 *             properties:
 *               accepted:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Réponse enregistrée
 */
router.post('/:id/respond', verifyToken(['livreur']), asyncHandler(respondToMission));

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: Livreur met à jour le statut (pending→picked)
 *     tags: [Orders]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [picked]
 *     responses:
 *       200:
 *         description: Statut mis à jour
 */
router.patch('/:id/status', verifyToken(['livreur']), asyncHandler(updateOrderStatus));

/**
 * @swagger
 * /orders/{id}/confirm:
 *   post:
 *     summary: Confirmer la livraison avec le code 4 chiffres
 *     tags: [Orders]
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
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *                 example: "4821"
 *     responses:
 *       200:
 *         description: Livraison confirmée
 *       400:
 *         description: Code incorrect
 */
router.post('/:id/confirm', verifyToken(['livreur']), asyncHandler(confirmDelivery));

/**
 * @swagger
 * /orders/{id}:
 *   delete:
 *     summary: Client annule sa commande (avant le pickup)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Commande annulée
 *       400:
 *         description: Impossible d'annuler à ce stade
 */
router.delete('/:id', verifyToken(['client']), asyncHandler(cancelOrder));

/**
 * @swagger
 * /orders/{id}/report:
 *   post:
 *     summary: Livreur signale un problème
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               note: { type: string }
 *     responses:
 *       200:
 *         description: Problème signalé
 */
router.post('/:id/report', verifyToken(['livreur']), asyncHandler(reportProblem));

module.exports = router;
