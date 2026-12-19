const Booking = require('../models/Booking');
const Charger = require('../models/Charger');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateSlot, estimate } = require('../utils/booking');

exports.createBooking = asyncHandler(async (req, res) => {
  const { chargerId, vehicleId, startTime, endTime } = req.body;
  const start = new Date(startTime);
  const end = new Date(endTime);

  const slotError = validateSlot(start, end);
  if (slotError) throw new ApiError(400, slotError);

  const charger = await Charger.findById(chargerId);
  if (!charger) throw new ApiError(404, 'Charger not found');
  if (charger.status !== 'available') throw new ApiError(409, 'Charger is under maintenance');

  const vehicle = req.user.vehicles.id(vehicleId);
  if (!vehicle) throw new ApiError(400, 'Select one of your registered vehicles');
  if (vehicle.connectorType !== charger.connectorType) {
    throw new ApiError(400, `Connector mismatch: vehicle uses ${vehicle.connectorType}, charger is ${charger.connectorType}`);
  }

  const clash = await Booking.exists({
    charger: charger._id,
    status: 'confirmed',
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  if (clash) throw new ApiError(409, 'This charger is already booked for that time slot');

  const { kwh, cost } = estimate(charger.powerKw, charger.pricePerKwh, start, end);
  const booking = await Booking.create({
    user: req.user._id,
    charger: charger._id,
    station: charger.station,
    vehicleName: vehicle.name,
    plateNumber: vehicle.plateNumber,
    startTime: start,
    endTime: end,
    estimatedKwh: kwh,
    estimatedCost: cost,
  });
  res.status(201).json({ booking });
});

exports.myBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .sort('-startTime')
    .populate('station', 'name address city')
    .populate('charger', 'label connectorType powerKw')
    .lean();
  res.json({ bookings });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only cancel your own bookings');
  }
  if (booking.status !== 'confirmed') throw new ApiError(409, `Booking is already ${booking.status}`);
  if (booking.startTime <= new Date()) throw new ApiError(409, 'Cannot cancel a booking that has started');
  booking.status = 'cancelled';
  await booking.save();
  res.json({ booking });
});
