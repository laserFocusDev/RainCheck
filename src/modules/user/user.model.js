const mongoose = require('mongoose');
 
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      match: [/^\+?[1-9]\d{9,14}$/, 'Invalid phone number'],
    },
    upiId: {
      type: String,
      required: [true, 'UPI ID is required'],
      unique: true,
      trim: true,
      match: [/^[\w.\-]+@[\w]+$/, 'Invalid UPI ID format'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    zone: {
      type: String,
      trim: true,
    },
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      unique: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  { timestamps: true }
);
 
// Indexes for fraud prevention lookups
userSchema.index({ phone: 1 });
userSchema.index({ upiId: 1 });
userSchema.index({ deviceId: 1 });
 
module.exports = mongoose.model('User', userSchema);