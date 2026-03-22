const Rating = require('../models/Rating');
const Order = require('../models/Order');
const User = require('../models/User');

// POST /api/ratings
const createRating = async (req, res) => {
  const { orderId, score } = req.body;

  if (!orderId || !score) {
    return res.status(400).json({ success: false, message: 'orderId et score requis' });
  }
  const scoreNum = Number(score);
  if (!Number.isInteger(scoreNum) || scoreNum < 1 || scoreNum > 5) {
    return res.status(400).json({ success: false, message: 'Score invalide (1 à 5)' });
  }

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.clientId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }
  if (order.status !== 'delivered') {
    return res.status(400).json({ success: false, message: 'La commande doit être livrée pour être notée' });
  }

  const existing = await Rating.findOne({ orderId });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Cette commande a déjà été notée' });
  }

  const rating = await Rating.create({
    orderId,
    clientId: req.user._id,
    driverId: order.driverId,
    score: scoreNum,
  });

  // Recalcule la note moyenne du livreur
  const allRatings = await Rating.find({ driverId: order.driverId });
  const avg = allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length;

  await User.findByIdAndUpdate(order.driverId, {
    rating: Math.round(avg * 10) / 10,
    totalDeliveries: allRatings.length,
  });

  res.status(201).json({ success: true, data: rating });
};

module.exports = { createRating };
