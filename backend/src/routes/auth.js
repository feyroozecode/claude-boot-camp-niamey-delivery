const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const { uploadDriverDocs } = require('../middleware/upload');
const { sendOtpHandler, verifyOtpHandler, registerDriverHandler, updateFcmToken, updateProfile } = require('../controllers/auth');

/**
 * @swagger
 * /auth/send-otp:
 *   post:
 *     summary: Envoyer un code OTP par SMS
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone]
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "+22796000001"
 *                 description: Numéro au format +227XXXXXXXX
 *     responses:
 *       200:
 *         description: OTP envoyé avec succès
 *       400:
 *         description: Numéro invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Compte bloqué (trop de tentatives)
 */
router.post('/send-otp', asyncHandler(sendOtpHandler));

/**
 * @swagger
 * /auth/verify-otp:
 *   post:
 *     summary: Vérifier le code OTP et se connecter
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone, code]
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "+22796000001"
 *               code:
 *                 type: string
 *                 example: "4821"
 *               name:
 *                 type: string
 *                 description: Nom complet (obligatoire pour un nouvel utilisateur)
 *                 example: "Maman Lawan"
 *     responses:
 *       200:
 *         description: Authentification réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 token: { type: string }
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Code invalide ou expiré
 */
router.post('/verify-otp', asyncHandler(verifyOtpHandler));

/**
 * @swagger
 * /auth/register-driver:
 *   post:
 *     summary: Compléter l'inscription en tant que livreur
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, district, vehicleType, cni, selfie]
 *             properties:
 *               name:
 *                 type: string
 *               district:
 *                 type: string
 *               vehicleType:
 *                 type: string
 *                 enum: [moto, velo, voiture]
 *               cni:
 *                 type: string
 *                 format: binary
 *                 description: Photo CNI recto (JPG/PNG, max 5MB)
 *               selfie:
 *                 type: string
 *                 format: binary
 *                 description: Selfie de vérification (JPG/PNG, max 5MB)
 *     responses:
 *       200:
 *         description: Inscription soumise, en attente de validation admin
 *       400:
 *         description: Champs manquants ou photos invalides
 */
router.post('/register-driver',
  verifyToken(['client', 'livreur']),
  uploadDriverDocs.fields([{ name: 'cni', maxCount: 1 }, { name: 'selfie', maxCount: 1 }]),
  asyncHandler(registerDriverHandler)
);

/**
 * @swagger
 * /auth/fcm-token:
 *   patch:
 *     summary: Mettre à jour le token FCM pour les notifications push
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fcmToken]
 *             properties:
 *               fcmToken: { type: string }
 *     responses:
 *       200:
 *         description: Token mis à jour
 */
router.patch('/fcm-token', verifyToken(), asyncHandler(updateFcmToken));
router.patch('/profile', verifyToken(), asyncHandler(updateProfile));

module.exports = router;
