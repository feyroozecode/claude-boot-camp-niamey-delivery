const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  name: { type: String },
  role: { type: String, enum: ['client', 'livreur', 'admin'], default: 'client' },

  // Livreur fields
  district: { type: String },
  vehicleType: { type: String, enum: ['moto', 'velo', 'voiture'] },
  cniPhoto: { type: String },
  selfiePhoto: { type: String },
  status: { type: String, enum: ['pending', 'active', 'rejected'], default: 'active' },
  isAvailable: { type: Boolean, default: false },
  lastActiveAt: { type: Date },

  // Stats
  rating: { type: Number, default: 0 },
  totalDeliveries: { type: Number, default: 0 },

  // FCM
  fcmToken: { type: String },

  // OTP
  otpCode: { type: String },
  otpExpiry: { type: Date },
  otpAttempts: { type: Number, default: 0 },
  otpBlockedUntil: { type: Date },
}, { timestamps: true });

userSchema.index({ district: 1, isAvailable: 1 });

module.exports = mongoose.model('User', userSchema);
