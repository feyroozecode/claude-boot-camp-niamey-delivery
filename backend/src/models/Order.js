const mongoose = require('mongoose');

const statusEventSchema = new mongoose.Schema({
  status: String,
  at: { type: Date, default: Date.now },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true, maxlength: 200 },
  fromDistrict: { type: String, required: true },
  toDistrict: { type: String, required: true },
  fromAddress: { type: String },
  toAddress: { type: String },
  recipientPhone: { type: String, required: true },
  timeSlot: {
    type: String,
    required: true,
    enum: ['8h-10h', '10h-12h', '14h-16h', '16h-18h'],
  },
  price: { type: Number },
  distance: { type: Number },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'picked', 'delivered', 'cancelled', 'no_driver'],
    default: 'pending',
  },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  confirmationCode: { type: String },
  confirmationAttempts: { type: Number, default: 0 },
  assignmentAttempts: { type: Number, default: 0 },
  statusTimeline: [statusEventSchema],
  hasProblem: { type: Boolean, default: false },
  problemNote: { type: String },
}, { timestamps: true });

orderSchema.index({ status: 1, fromDistrict: 1 });
orderSchema.index({ clientId: 1 });
orderSchema.index({ driverId: 1 });

module.exports = mongoose.model('Order', orderSchema);
