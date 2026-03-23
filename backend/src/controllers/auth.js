const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Config = require('../models/Config');
const { generateOTP } = require('../utils/generateOTP');
const { sendOTP } = require('../services/sms');

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /api/auth/send-otp
const sendOtpHandler = async (req, res) => {
  const { phone } = req.body;
  if (!phone || !/^\+227\d{8}$/.test(phone)) {
    return res.status(400).json({ success: false, message: 'Numéro invalide (format: +227XXXXXXXX)' });
  }

  // Récupère config
  const [maxAttemptsDoc, expiryDoc, blockDoc] = await Promise.all([
    Config.findOne({ key: 'otpMaxAttempts' }),
    Config.findOne({ key: 'otpExpiryMinutes' }),
    Config.findOne({ key: 'otpBlockMinutes' }),
  ]);
  const maxAttempts = maxAttemptsDoc?.value ?? 3;
  const expiryMinutes = expiryDoc?.value ?? 5;
  const blockMinutes = blockDoc?.value ?? 15;

  let user = await User.findOne({ phone });

  // Vérifie blocage
  if (user?.otpBlockedUntil && user.otpBlockedUntil > new Date()) {
    const remaining = Math.ceil((user.otpBlockedUntil - Date.now()) / 60000);
    return res.status(429).json({
      success: false,
      message: `Trop de tentatives. Réessayez dans ${remaining} minutes.`,
    });
  }

  const code = generateOTP();
  const expiry = new Date(Date.now() + expiryMinutes * 60 * 1000);

  if (!user) {
    user = await User.create({ phone, otpCode: code, otpExpiry: expiry, otpAttempts: 0 });
  } else {
    user.otpCode = code;
    user.otpExpiry = expiry;
    user.otpAttempts = 0;
    user.otpBlockedUntil = undefined;
    await user.save();
  }

  await sendOTP(phone, code);

  res.json({ success: true, message: 'Code OTP envoyé' });
};

// POST /api/auth/verify-otp
const verifyOtpHandler = async (req, res) => {
  const { phone, code, name } = req.body;
  if (!phone || !code) {
    return res.status(400).json({ success: false, message: 'Téléphone et code requis' });
  }

  const maxAttemptsDoc = await Config.findOne({ key: 'otpMaxAttempts' });
  const blockMinutesDoc = await Config.findOne({ key: 'otpBlockMinutes' });
  const maxAttempts = maxAttemptsDoc?.value ?? 3;
  const blockMinutes = blockMinutesDoc?.value ?? 15;

  const user = await User.findOne({ phone });
  if (!user || !user.otpCode) {
    return res.status(400).json({ success: false, message: 'Aucun OTP en attente pour ce numéro' });
  }

  // Vérifie blocage
  if (user.otpBlockedUntil && user.otpBlockedUntil > new Date()) {
    const remaining = Math.ceil((user.otpBlockedUntil - Date.now()) / 60000);
    return res.status(429).json({
      success: false,
      message: `Compte bloqué. Réessayez dans ${remaining} minutes.`,
    });
  }

  // Vérifie expiration
  if (user.otpExpiry < new Date()) {
    return res.status(400).json({ success: false, message: 'Code OTP expiré' });
  }

  // Vérifie code
  if (user.otpCode !== String(code)) {
    user.otpAttempts += 1;
    if (user.otpAttempts >= maxAttempts) {
      user.otpBlockedUntil = new Date(Date.now() + blockMinutes * 60 * 1000);
    }
    await user.save();
    const remaining = maxAttempts - user.otpAttempts;
    return res.status(400).json({
      success: false,
      message: remaining > 0
        ? `Code incorrect. ${remaining} tentative(s) restante(s).`
        : `Compte bloqué ${blockMinutes} minutes.`,
    });
  }

  // OTP valide — nettoie et connecte
  const isNewUser = !user.name;
  user.otpCode = undefined;
  user.otpExpiry = undefined;
  user.otpAttempts = 0;
  user.otpBlockedUntil = undefined;
  if (name && isNewUser) user.name = name;
  if (user.role !== 'livreur' && user.role !== 'admin') user.status = 'active';
  await user.save();

  const token = signToken(user._id);

  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      phone: user.phone,
      name: user.name,
      role: user.role,
      status: user.status,
      isNewUser,
    },
  });
};

// POST /api/auth/register-driver
const registerDriverHandler = async (req, res) => {
  const { name, district, vehicleType } = req.body;
  const userId = req.user._id;

  if (!name || !district || !vehicleType) {
    return res.status(400).json({ success: false, message: 'nom, quartier et type de véhicule requis' });
  }

  if (!['moto', 'velo', 'voiture'].includes(vehicleType)) {
    return res.status(400).json({ success: false, message: 'Type de véhicule invalide' });
  }

  const cniPhoto = req.files?.cni?.[0]?.filename;
  const selfiePhoto = req.files?.selfie?.[0]?.filename;

  if (!cniPhoto || !selfiePhoto) {
    return res.status(400).json({ success: false, message: 'Photo CNI et selfie obligatoires' });
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { name, district, vehicleType, cniPhoto, selfiePhoto, role: 'livreur', status: 'pending' },
    { new: true }
  );

  res.json({
    success: true,
    message: 'Inscription soumise. En attente de validation admin.',
    user: { id: user._id, name: user.name, role: user.role, status: user.status },
  });
};

// PATCH /api/auth/fcm-token
const updateFcmToken = async (req, res) => {
  const { fcmToken } = req.body;
  if (!fcmToken) return res.status(400).json({ success: false, message: 'fcmToken requis' });

  await User.findByIdAndUpdate(req.user._id, { fcmToken });
  res.json({ success: true });
};

// PATCH /api/auth/profile — set name for new users after OTP verification
const updateProfile = async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nom requis' });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: name.trim() },
    { new: true }
  ).select('id phone name role status district vehicleType rating totalDeliveries isAvailable');
  res.json({ success: true, user });
};

module.exports = { sendOtpHandler, verifyOtpHandler, registerDriverHandler, updateFcmToken, updateProfile };
