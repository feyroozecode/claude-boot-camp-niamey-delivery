/**
 * Service de matching livreur.
 * Cherche un livreur disponible pour une commande.
 * Stratégie: district de départ → districts adjacents → max 3 tentatives au total.
 */

const User = require('../models/User');
const Order = require('../models/Order');
const District = require('../models/District');
const Config = require('../models/Config');
const { sendMissionNotification, sendNoDriverNotification } = require('./fcm');

// Timeout pour attendre la réponse d'un livreur (en ms)
const MATCH_TIMEOUT_MS = 60 * 1000;

// Stocke les résolvers des promesses en attente par orderId
const pendingResponses = new Map();

/**
 * Appelé quand un livreur répond (accepte ou refuse).
 * @param {string} orderId
 * @param {boolean} accepted
 * @param {string} driverId
 */
const resolveDriverResponse = (orderId, accepted, driverId) => {
  const resolver = pendingResponses.get(String(orderId));
  if (resolver) {
    resolver({ accepted, driverId });
    pendingResponses.delete(String(orderId));
  }
};

/**
 * Attend la réponse d'un livreur avec timeout.
 * @returns {{ accepted: boolean, driverId: string } | null} null = timeout
 */
const waitForResponse = (orderId, timeoutMs) => {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pendingResponses.delete(String(orderId));
      resolve(null); // timeout
    }, timeoutMs);

    pendingResponses.set(String(orderId), ({ accepted, driverId }) => {
      clearTimeout(timer);
      resolve({ accepted, driverId });
    });
  });
};

/**
 * Lance le processus de matching pour une commande.
 * Tourne en arrière-plan (non-bloquant pour la réponse HTTP).
 */
const startMatching = async (orderId) => {
  const [order, maxAttemptsDoc, timeoutDoc] = await Promise.all([
    Order.findById(orderId).populate('clientId', 'fcmToken'),
    Config.findOne({ key: 'matchingMaxAttempts' }),
    Config.findOne({ key: 'matchingTimeoutSeconds' }),
  ]);

  if (!order) return;

  const maxAttempts = maxAttemptsDoc?.value ?? 3;
  const timeoutMs = (timeoutDoc?.value ?? 60) * 1000;

  // Récupère le district de départ et ses adjacents
  const district = await District.findOne({ name: order.fromDistrict });
  const searchDistricts = [order.fromDistrict, ...(district?.adjacentDistricts ?? [])];

  // Récupère commission pour calculer prix net livreur
  const commissionDoc = await Config.findOne({ key: 'commission' });
  const commission = commissionDoc?.value ?? 0.15;
  const prixNet = Math.round(order.price * (1 - commission));

  let attempts = 0;
  const triedDriverIds = [];

  for (const searchDistrict of searchDistricts) {
    if (attempts >= maxAttempts) break;

    // Cherche livreurs dispo dans ce district, exclus déjà essayés
    const drivers = await User.find({
      role: 'livreur',
      status: 'active',
      isAvailable: true,
      district: searchDistrict,
      _id: { $nin: triedDriverIds },
    });

    for (const driver of drivers) {
      if (attempts >= maxAttempts) break;
      attempts++;
      triedDriverIds.push(driver._id);

      // Envoie notification FCM
      await sendMissionNotification(driver.fcmToken, {
        orderId: order._id,
        fromDistrict: order.fromDistrict,
        toDistrict: order.toDistrict,
        prixNet,
        description: order.description,
        timeSlot: order.timeSlot,
      });

      // Attend la réponse
      const response = await waitForResponse(order._id, timeoutMs);

      if (response?.accepted) {
        // Livreur a accepté — met à jour la commande
        await Order.findByIdAndUpdate(order._id, {
          status: 'assigned',
          driverId: driver._id,
          assignmentAttempts: attempts,
          $push: { statusTimeline: { status: 'assigned', at: new Date() } },
        });
        return;
      }
      // Refus ou timeout → essaie le suivant
    }
  }

  // Aucun livreur trouvé après maxAttempts
  await Order.findByIdAndUpdate(order._id, {
    status: 'no_driver',
    assignmentAttempts: attempts,
  });
  await sendNoDriverNotification(order.clientId?.fcmToken, order._id);
};

module.exports = { startMatching, resolveDriverResponse };
