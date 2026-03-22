const Order = require('../models/Order');
const { calcPrice } = require('../utils/calcPrice');
const { generateConfirmationCode } = require('../utils/generateOTP');
const { startMatching, resolveDriverResponse } = require('../services/matching');

const TIME_SLOTS = ['8h-10h', '10h-12h', '14h-16h', '16h-18h'];

// POST /api/orders
const createOrder = async (req, res) => {
  const { description, fromDistrict, toDistrict, fromAddress, toAddress, recipientPhone, timeSlot } = req.body;

  if (!description || !fromDistrict || !toDistrict || !recipientPhone || !timeSlot) {
    return res.status(400).json({ success: false, message: 'Champs obligatoires manquants' });
  }
  if (fromDistrict === toDistrict) {
    return res.status(400).json({ success: false, message: 'Les quartiers de départ et d\'arrivée doivent être différents' });
  }
  if (!TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'Créneau invalide' });
  }
  if (!/^\+227\d{8}$/.test(recipientPhone)) {
    return res.status(400).json({ success: false, message: 'Téléphone destinataire invalide' });
  }

  const { price, distance } = await calcPrice(fromDistrict, toDistrict);
  const confirmationCode = generateConfirmationCode();

  const order = await Order.create({
    clientId: req.user._id,
    description,
    fromDistrict,
    toDistrict,
    fromAddress,
    toAddress,
    recipientPhone,
    timeSlot,
    price,
    distance,
    confirmationCode,
    statusTimeline: [{ status: 'pending', at: new Date() }],
  });

  res.status(201).json({ success: true, data: order });
};

// POST /api/orders/:id/assign — déclenche matching (non-bloquant)
const assignOrder = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.clientId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }
  if (order.status !== 'pending') {
    return res.status(400).json({ success: false, message: 'La commande n\'est pas en attente' });
  }

  // Lance matching en arrière-plan
  startMatching(order._id).catch(console.error);

  res.json({ success: true, message: 'Recherche d\'un livreur en cours...' });
};

// GET /api/orders/my
const getMyOrders = async (req, res) => {
  const query = req.user.role === 'livreur'
    ? { driverId: req.user._id }
    : { clientId: req.user._id };

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .populate('driverId', 'name rating totalDeliveries vehicleType phone')
    .populate('clientId', 'name phone');

  res.json({ success: true, data: orders });
};

// GET /api/orders/:id
const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('driverId', 'name rating totalDeliveries vehicleType phone')
    .populate('clientId', 'name phone');

  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });

  const userId = req.user._id.toString();
  const isOwner = order.clientId._id.toString() === userId;
  const isAssignedDriver = order.driverId?._id?.toString() === userId;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAssignedDriver && !isAdmin) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }

  // N'expose le code de confirmation qu'au client
  if (!isOwner && !isAdmin) {
    order.confirmationCode = undefined;
  }

  res.json({ success: true, data: order });
};

// PATCH /api/orders/:id/status — livreur met à jour le statut
const updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const allowedTransitions = { assigned: 'picked' };
  const order = await Order.findById(req.params.id);

  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.driverId?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }
  if (allowedTransitions[order.status] !== status) {
    return res.status(400).json({
      success: false,
      message: `Transition invalide: ${order.status} → ${status}`,
    });
  }

  order.status = status;
  order.statusTimeline.push({ status, at: new Date() });
  await order.save();

  res.json({ success: true, data: order });
};

// POST /api/orders/:id/respond — livreur accepte ou refuse la mission
const respondToMission = async (req, res) => {
  const { accepted } = req.body;
  if (typeof accepted !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Champ accepted (boolean) requis' });
  }

  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.status !== 'pending') {
    return res.status(400).json({ success: false, message: 'Cette commande n\'est plus disponible' });
  }

  resolveDriverResponse(order._id, accepted, req.user._id);

  res.json({ success: true, message: accepted ? 'Mission acceptée' : 'Mission refusée' });
};

// POST /api/orders/:id/confirm — livreur saisit le code de confirmation
const confirmDelivery = async (req, res) => {
  const { code } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.driverId?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }
  if (order.status !== 'picked') {
    return res.status(400).json({ success: false, message: 'Le colis doit être récupéré d\'abord' });
  }

  if (order.confirmationCode !== String(code)) {
    order.confirmationAttempts += 1;
    await order.save();

    if (order.confirmationAttempts >= 3) {
      // Alerte admin — flag la commande
      order.hasProblem = true;
      order.problemNote = 'Code de confirmation incorrect 3 fois';
      await order.save();
      console.error(`[ALERT] Commande ${order._id}: 3 tentatives de code incorrectes`);
      return res.status(400).json({ success: false, message: 'Code incorrect. Alerte admin envoyée.' });
    }

    return res.status(400).json({
      success: false,
      message: `Code incorrect. ${3 - order.confirmationAttempts} tentative(s) restante(s).`,
    });
  }

  order.status = 'delivered';
  order.statusTimeline.push({ status: 'delivered', at: new Date() });
  order.confirmationAttempts = 0;
  await order.save();

  res.json({ success: true, message: 'Livraison confirmée', data: order });
};

// DELETE /api/orders/:id — client annule
const cancelOrder = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.clientId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }
  if (['picked', 'delivered', 'cancelled'].includes(order.status)) {
    return res.status(400).json({ success: false, message: 'Impossible d\'annuler à ce stade' });
  }

  order.status = 'cancelled';
  order.statusTimeline.push({ status: 'cancelled', at: new Date() });
  await order.save();

  res.json({ success: true, message: 'Commande annulée' });
};

// POST /api/orders/:id/report — livreur signale un problème
const reportProblem = async (req, res) => {
  const { note } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable' });
  if (order.driverId?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Accès interdit' });
  }

  order.hasProblem = true;
  order.problemNote = note || 'Problème signalé par le livreur';
  await order.save();

  console.error(`[REPORT] Commande ${order._id}: ${order.problemNote}`);
  res.json({ success: true, message: 'Problème signalé à l\'admin' });
};

module.exports = {
  createOrder, assignOrder, getMyOrders, getOrder,
  updateOrderStatus, respondToMission, confirmDelivery,
  cancelOrder, reportProblem,
};
