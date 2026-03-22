const mongoose = require('mongoose');

const districtSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  adjacentDistricts: [{ type: String }],
  distanceMatrix: { type: Map, of: Number },
}, { timestamps: false });

module.exports = mongoose.model('District', districtSchema);
