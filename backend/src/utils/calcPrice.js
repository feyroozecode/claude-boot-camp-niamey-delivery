const Config = require('../models/Config');
const District = require('../models/District');

const calcPrice = async (fromDistrict, toDistrict) => {
  const [baseFeeDoc, perKmFeeDoc, district] = await Promise.all([
    Config.findOne({ key: 'baseFee' }),
    Config.findOne({ key: 'perKmFee' }),
    District.findOne({ name: fromDistrict }),
  ]);

  if (!district) throw Object.assign(new Error(`Quartier introuvable: ${fromDistrict}`), { status: 400 });

  const distance = district.distanceMatrix.get(toDistrict);
  if (distance === undefined) {
    throw Object.assign(new Error(`Distance inconnue entre ${fromDistrict} et ${toDistrict}`), { status: 400 });
  }

  const baseFee = baseFeeDoc?.value ?? 500;
  const perKmFee = perKmFeeDoc?.value ?? 250;
  const price = Math.round(baseFee + perKmFee * distance); // Formule de calcul de PRIX

  return { price, distance, baseFee, perKmFee };
};

module.exports = { calcPrice };
