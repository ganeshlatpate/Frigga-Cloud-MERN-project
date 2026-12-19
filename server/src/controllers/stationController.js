const Station = require('../models/Station');
const Charger = require('../models/Charger');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.listStations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.city) filter.city = new RegExp(`^${req.query.city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const stations = await Station.find(filter).sort('name').lean();
  const chargers = await Charger.find({ station: { $in: stations.map((s) => s._id) } }).lean();
  const byStation = chargers.reduce((m, c) => ((m[c.station] = m[c.station] || []).push(c), m), {});
  res.json({ stations: stations.map((s) => ({ ...s, chargers: byStation[s._id] || [] })) });
});

exports.getStation = asyncHandler(async (req, res) => {
  const station = await Station.findById(req.params.id).lean();
  if (!station) throw new ApiError(404, 'Station not found');
  const chargers = await Charger.find({ station: station._id }).lean();
  res.json({ station: { ...station, chargers } });
});

// Which of the station's chargers are free for a given window? (used by the booking UI)
exports.getAvailability = asyncHandler(async (req, res) => {
  const start = new Date(req.query.start);
  const end = new Date(req.query.end);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) throw new ApiError(400, 'Valid start and end are required');
  const chargers = await Charger.find({ station: req.params.id }).lean();
  const busy = await Booking.find({
    charger: { $in: chargers.map((c) => c._id) },
    status: 'confirmed',
    startTime: { $lt: end },
    endTime: { $gt: start },
  }).distinct('charger');
  const busySet = new Set(busy.map(String));
  res.json({
    chargers: chargers.map((c) => ({ ...c, available: c.status === 'available' && !busySet.has(String(c._id)) })),
  });
});

exports.createStation = asyncHandler(async (req, res) => {
  const station = await Station.create(req.body);
  res.status(201).json({ station });
});

exports.addCharger = asyncHandler(async (req, res) => {
  if (!(await Station.exists({ _id: req.params.id }))) throw new ApiError(404, 'Station not found');
  const charger = await Charger.create({ ...req.body, station: req.params.id });
  res.status(201).json({ charger });
});
