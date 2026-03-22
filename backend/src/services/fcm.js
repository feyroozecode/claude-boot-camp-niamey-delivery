/**
 * Service Firebase Cloud Messaging.
 * Initialisation lazy pour éviter l'erreur si les credentials ne sont pas configurées.
 */

let admin;

const getAdmin = () => {
  if (!admin) {
    admin = require('firebase-admin');
    if (!admin.apps.length) {
      if (!process.env.FIREBASE_PROJECT_ID) {
        // Mock mode si Firebase non configuré
        return null;
      }
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
      });
    }
  }
  return admin;
};

/**
 * Envoie une notification push à un livreur.
 * @param {string} fcmToken - Token FCM du livreur
 * @param {object} payload - Données de la mission
 */
const sendMissionNotification = async (fcmToken, payload) => {
  const adminApp = getAdmin();

  if (!adminApp || !fcmToken) {
    console.log(`\n🔔 FCM MOCK — Mission envoyée:`, JSON.stringify(payload, null, 2), '\n');
    return { mock: true };
  }

  const message = {
    token: fcmToken,
    notification: {
      title: 'Nouvelle mission disponible',
      body: `${payload.fromDistrict} → ${payload.toDistrict} — ${payload.prixNet} FCFA`,
    },
    data: {
      orderId: String(payload.orderId),
      fromDistrict: payload.fromDistrict,
      toDistrict: payload.toDistrict,
      prixNet: String(payload.prixNet),
      description: payload.description,
      timeSlot: payload.timeSlot,
      type: 'new_mission',
    },
    android: { priority: 'high' },
    apns: { payload: { aps: { contentAvailable: true } } },
  };

  return adminApp.messaging().send(message);
};

/**
 * Notifie le client qu'aucun livreur n'est disponible.
 */
const sendNoDriverNotification = async (fcmToken, orderId) => {
  const adminApp = getAdmin();
  if (!adminApp || !fcmToken) {
    console.log(`\n🔔 FCM MOCK — Aucun livreur disponible pour commande ${orderId}\n`);
    return;
  }
  return adminApp.messaging().send({
    token: fcmToken,
    notification: {
      title: 'Aucun livreur disponible',
      body: 'Veuillez réessayer dans quelques minutes.',
    },
    data: { orderId: String(orderId), type: 'no_driver' },
  });
};

module.exports = { sendMissionNotification, sendNoDriverNotification };
