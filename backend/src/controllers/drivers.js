const User = require('../models/User');
const Order = require('../models/Order');
const Payment = require('../models/Payment');

// PATCH /api/drivers/availability
const updateAvailability = async (req, res) => {
  const { isAvailable, district } = req.body;

  if (req.user.role !== 'livreur') {
    return res.status(403).json({ success: false, message: 'Réservé aux livreurs' });
  }
  if (req.user.status !== 'active') {
    return res.status(403).json({ success: false, message: 'Compte en attente de validation' });
  }

  const update = { isAvailable, lastActiveAt: new Date() };
  if (district) update.district = district;

  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true })
    .select('isAvailable district lastActiveAt');

  res.json({ success: true, data: user });
};

// GET /api/drivers/dashboard
const getDriverDashboard = async (req, res) => {
  const driverId = req.user._id;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [todayOrders, allOrders, driver] = await Promise.all([
    Order.find({ driverId, status: 'delivered', updatedAt: { $gte: startOfDay } }),
    Order.find({ driverId, status: 'delivered' }).sort({ createdAt: -1 }).limit(50)
      .populate('clientId', 'name'),
    User.findById(driverId).select('rating totalDeliveries isAvailable district'),
  ]);

  // Gains du jour (85% du prix pour paiements cash déjà confirmés)
  const todayOrderIds = todayOrders.map(o => o._id);
  const todayPayments = await Payment.find({ orderId: { $in: todayOrderIds }, status: 'confirmed' });
  const gainsJour = todayPayments.reduce((sum, p) => sum + (p.driverAmount || 0), 0);

  res.json({
    success: true,
    data: {
      gainsJour,
      missionsJour: todayOrders.length,
      noteMoyenne: driver.rating,
      totalMissions: driver.totalDeliveries,
      isAvailable: driver.isAvailable,
      district: driver.district,
      historique: allOrders.map(o => ({
        id: o._id,
        trajet: `${o.fromDistrict} → ${o.toDistrict}`,
        montant: o.price,
        date: o.createdAt,
        statut: o.status,
      })),
    },
  });
};

module.exports = { updateAvailability, getDriverDashboard };
