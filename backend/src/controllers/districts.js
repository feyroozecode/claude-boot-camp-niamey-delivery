const District = require('../models/District');
const { calcPrice } = require('../utils/calcPrice');

// GET /api/districts
const getDistricts = async (req, res) => {
  const districts = await District.find({}).select('name adjacentDistricts distanceMatrix');
  res.json({ success: true, data: districts });
};

// GET /api/districts/price?from=X&to=Y
const getPrice = async (req, res) => {
  const { from, to } = req.query;
  if (!from || !to) {
    return res.status(400).json({ success: false, message: 'Paramètres from et to requis' });
  }
  if (from === to) {
    return res.status(400).json({ success: false, message: 'Le quartier de départ et d\'arrivée doivent être différents' });
  }

  const { price, distance, baseFee, perKmFee } = await calcPrice(from, to);

  res.json({
    success: true,
    data: { price, distance, baseFee, perKmFee, formula: `${baseFee} + ${perKmFee} x ${distance}km` },
  });
};

module.exports = { getDistricts, getPrice };
