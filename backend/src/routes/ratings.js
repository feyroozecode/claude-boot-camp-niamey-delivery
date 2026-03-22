const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const { createRating } = require('../controllers/ratings');

/**
 * @swagger
 * /ratings:
 *   post:
 *     summary: Noter un livreur après livraison (1 à 5 étoiles)
 *     tags: [Ratings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, score]
 *             properties:
 *               orderId:
 *                 type: string
 *               score:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *     responses:
 *       201:
 *         description: Note enregistrée et moyenne livreur recalculée
 *       400:
 *         description: Score invalide ou commande déjà notée
 */
router.post('/', verifyToken(['client']), asyncHandler(createRating));

module.exports = router;
