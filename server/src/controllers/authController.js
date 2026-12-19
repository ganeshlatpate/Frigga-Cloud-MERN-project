const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const sign = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, vehicles: u.vehicles });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'Email already registered');
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  res.json({ token: sign(user), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => res.json({ user: publicUser(req.user) }));

exports.addVehicle = asyncHandler(async (req, res) => {
  req.user.vehicles.push(req.body);
  await req.user.save();
  res.status(201).json({ user: publicUser(req.user) });
});

exports.removeVehicle = asyncHandler(async (req, res) => {
  const v = req.user.vehicles.id(req.params.vehicleId);
  if (!v) throw new ApiError(404, 'Vehicle not found');
  v.deleteOne();
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});
