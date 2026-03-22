const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { getDistricts, getPrice } = require('../controllers/districts');

/**
 * @swagger
 * /districts:
 *   get:
 *     summary: Liste des quartiers de Niamey avec matrice des distances
 *     tags: [Districts]
 *     responses:
 *       200:
 *         description: Liste des quartiers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       name: { type: string }
 *                       adjacentDistricts:
 *                         type: array
 *                         items: { type: string }
 */
router.get('/', asyncHandler(getDistricts));

/**
 * @swagger
 * /districts/price:
 *   get:
 *     summary: Calculer le prix d'une livraison entre deux quartiers
 *     tags: [Districts]
 *     parameters:
 *       - in: query
 *         name: from
 *         required: true
 *         schema: { type: string }
 *         description: Quartier de départ
 *         example: Plateau
 *       - in: query
 *         name: to
 *         required: true
 *         schema: { type: string }
 *         description: Quartier d'arrivée
 *         example: Bassora
 *     responses:
 *       200:
 *         description: Prix calculé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     price: { type: number, example: 3625 }
 *                     distance: { type: number, example: 12.5 }
 *                     baseFee: { type: number, example: 500 }
 *                     perKmFee: { type: number, example: 250 }
 *                     formula: { type: string, example: "500 + 250 x 12.5km" }
 *       400:
 *         description: Quartiers identiques ou introuvables
 */
router.get('/price', asyncHandler(getPrice));

module.exports = router;
