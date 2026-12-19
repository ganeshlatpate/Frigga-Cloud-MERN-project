const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    charger: { type: mongoose.Schema.Types.ObjectId, ref: 'Charger', required: true, index: true },
    station: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', required: true },
    vehicleName: { type: String, required: true, trim: true },
    plateNumber: { type: String, required: true, trim: true, uppercase: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    estimatedKwh: { type: Number, required: true, min: 0 },
    estimatedCost: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['confirmed', 'cancelled', 'completed'], default: 'confirmed' },
  },
  { timestamps: true }
);

bookingSchema.index({ charger: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
