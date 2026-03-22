const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Config = require('../models/Config');

// POST /api/payments
const createPayment = async (req, res) => {
  const { orderId, method } = req.body;

  if (!orderId || !method) {
    return res.status(400).json({ success: false, message: 'orderId et method requis' });
  }
  if (!['cash', 'mobile_money'].includes(method)) {
    return res.status(400).json({ success: false, message: 'Méthode invalide (cash ou mobile_money)' });
  }

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.clientId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }
  if (order.status !== 'delivered') {
    return res.status(400).json({ success: false, message: 'La commande doit être livrée avant paiement' });
  }

  const existingPayment = await Payment.findOne({ orderId });
  if (existingPayment) {
    return res.status(400).json({ success: false, message: 'Paiement déjà enregistré pour cette commande' });
  }

  const commissionDoc = await Config.findOne({ key: 'commission' });
  const commission = commissionDoc?.value ?? 0.15;
  const platformFee = Math.round(order.price * commission);
  const driverAmount = order.price - platformFee;

  const paymentData = {
    orderId,
    amount: order.price,
    method,
    platformFee,
    driverAmount,
  };

  if (method === 'cash') {
    paymentData.status = 'confirmed';
  } else {
    // mobile_money — upload obligatoire
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Reçu mobile money obligatoire' });
    }
    paymentData.receiptPhoto = req.file.filename;
    paymentData.status = 'pending';

    // Retourne aussi le numéro de dépôt
    const mobileMoneyNumberDoc = await Config.findOne({ key: 'mobileMoneyNumber' });
    paymentData._mobileMoneyNumber = mobileMoneyNumberDoc?.value;
  }

  const payment = await Payment.create(paymentData);

  const responseData = { ...payment.toObject() };
  if (paymentData._mobileMoneyNumber) {
    responseData.mobileMoneyNumber = paymentData._mobileMoneyNumber;
  }

  res.status(201).json({ success: true, data: responseData });
};

// GET /api/payments/mobile-number — numéro mobile money à afficher avant paiement
const getMobileMoneyNumber = async (req, res) => {
  const doc = await Config.findOne({ key: 'mobileMoneyNumber' });
  res.json({ success: true, number: doc?.value ?? '' });
};

module.exports = { createPayment, getMobileMoneyNumber };
