const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  amount: { type: Number, required: true },
  method: { type: String, enum: ['cash', 'mobile_money'], required: true },
  receiptPhoto: { type: String },
  status: { type: String, enum: ['pending', 'confirmed'], default: 'pending' },
  confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  platformFee: { type: Number },
  driverAmount: { type: Number },
}, { timestamps: true });

paymentSchema.index({ orderId: 1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
