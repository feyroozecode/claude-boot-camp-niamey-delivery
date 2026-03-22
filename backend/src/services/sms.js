/**
 * Service SMS — mock en dev, Africa's Talking en prod.
 * Pour passer en prod: SMS_MODE=africas_talking dans .env
 */

const sendOTP = async (phone, code) => {
  if (process.env.SMS_MODE === 'africas_talking') {
    const AfricasTalking = require('africastalking');
    const at = AfricasTalking({
      apiKey: process.env.AT_API_KEY,
      username: process.env.AT_USERNAME,
    });
    await at.SMS.send({
      to: [phone],
      message: `Votre code de vérification Niamey Delivery: ${code}. Valable 5 minutes.`,
    });
  } else {
    // Mock — log en console
    console.log(`\n📱 OTP MOCK — ${phone}: ${code}\n`);
  }
};

module.exports = { sendOTP };
