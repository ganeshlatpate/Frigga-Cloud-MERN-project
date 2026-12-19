const mongoose = require('mongoose');

const chargerSchema = new mongoose.Schema(
  {
    station: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', required: true, index: true },
    label: { type: String, required: true, trim: true },
    connectorType: { type: String, required: true, enum: ['CCS2', 'CHAdeMO', 'Type2', 'GB/T'] },
    powerKw: { type: Number, required: true, min: 1 },
    pricePerKwh: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['available', 'maintenance'], default: 'available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Charger', chargerSchema);
