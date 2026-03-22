const User = require('../models/User');
const Payment = require('../models/Payment');

// GET /api/admin/drivers/pending
const getPendingDrivers = async (req, res) => {
  const drivers = await User.find({ role: 'livreur', status: 'pending' })
    .select('name phone district vehicleType cniPhoto selfiePhoto createdAt');
  res.json({ success: true, data: drivers });
};

// PATCH /api/admin/drivers/:id/validate
const validateDriver = async (req, res) => {
  const { action } = req.body; // 'approve' | 'reject'
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Action invalide (approve ou reject)' });
  }

  const driver = await User.findById(req.params.id);
  if (!driver || driver.role !== 'livreur') {
    return res.status(404).json({ success: false, message: 'Livreur introuvable' });
  }

  driver.status = action === 'approve' ? 'active' : 'rejected';
  await driver.save();

  res.json({ success: true, message: action === 'approve' ? 'Livreur validé' : 'Livreur rejeté' });
};

// GET /api/admin/payments/pending
const getPendingPayments = async (req, res) => {
  const payments = await Payment.find({ method: 'mobile_money', status: 'pending' })
    .populate('orderId', 'fromDistrict toDistrict price clientId')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: payments });
};

// PATCH /api/admin/payments/:id/validate
const validatePayment = async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) return res.status(404).json({ success: false, message: 'Paiement introuvable' });
  if (payment.status !== 'pending') {
    return res.status(400).json({ success: false, message: 'Paiement déjà traité' });
  }

  payment.status = 'confirmed';
  payment.confirmedBy = req.user._id;
  await payment.save();

  res.json({ success: true, message: 'Paiement confirmé' });
};

module.exports = { getPendingDrivers, validateDriver, getPendingPayments, validatePayment };
