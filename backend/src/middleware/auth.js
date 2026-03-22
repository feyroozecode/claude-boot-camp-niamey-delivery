const jwt = require('jsonwebtoken');
const User = require('../models/User');

const verifyToken = (roles = []) => async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Token manquant' });
  }

  const token = header.split(' ')[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Token invalide ou expiré' });
  }

  const user = await User.findById(payload.id).select('-otpCode -otpExpiry');
  if (!user) {
    return res.status(401).json({ success: false, message: 'Utilisateur introuvable' });
  }

  if (roles.length && !roles.includes(user.role)) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }

  req.user = user;
  next();
};

module.exports = { verifyToken };
