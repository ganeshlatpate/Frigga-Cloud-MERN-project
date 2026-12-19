const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, adminOnly } = require('../middleware/auth');
const auth = require('../controllers/authController');
const stations = require('../controllers/stationController');
const bookings = require('../controllers/bookingController');

const router = express.Router();
const CONNECTORS = ['CCS2', 'CHAdeMO', 'Type2', 'GB/T'];
const mongoId = (name, where = param) => where(name).isMongoId().withMessage(`Invalid ${name}`);

// Auth
router.post(
  '/auth/register',
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  auth.register
);
router.post(
  '/auth/login',
  [body('email').trim().isEmail().withMessage('Valid email is required'), body('password').notEmpty().withMessage('Password is required')],
  validate,
  auth.login
);
router.get('/auth/me', protect, auth.me);
router.post(
  '/auth/vehicles',
  protect,
  [
    body('name').trim().notEmpty().withMessage('Vehicle name is required'),
    body('plateNumber').trim().notEmpty().withMessage('Plate number is required'),
    body('connectorType').isIn(CONNECTORS).withMessage(`Connector must be one of ${CONNECTORS.join(', ')}`),
  ],
  validate,
  auth.addVehicle
);
router.delete('/auth/vehicles/:vehicleId', protect, [mongoId('vehicleId')], validate, auth.removeVehicle);

// Stations & chargers
router.get('/stations', stations.listStations);
router.get('/stations/:id', [mongoId('id')], validate, stations.getStation);
router.get('/stations/:id/availability', [mongoId('id')], validate, stations.getAvailability);
router.post(
  '/stations',
  protect,
  adminOnly,
  [body('name').trim().notEmpty(), body('address').trim().notEmpty(), body('city').trim().notEmpty()],
  validate,
  stations.createStation
);
router.post(
  '/stations/:id/chargers',
  protect,
  adminOnly,
  [
    mongoId('id'),
    body('label').trim().notEmpty().withMessage('Label is required'),
    body('connectorType').isIn(CONNECTORS).withMessage('Invalid connector type'),
    body('powerKw').isFloat({ gt: 0 }).withMessage('powerKw must be > 0'),
    body('pricePerKwh').isFloat({ min: 0 }).withMessage('pricePerKwh must be >= 0'),
  ],
  validate,
  stations.addCharger
);

// Bookings
router.post(
  '/bookings',
  protect,
  [
    mongoId('chargerId', body),
    mongoId('vehicleId', body),
    body('startTime').isISO8601().withMessage('startTime must be an ISO date'),
    body('endTime').isISO8601().withMessage('endTime must be an ISO date'),
  ],
  validate,
  bookings.createBooking
);
router.get('/bookings/mine', protect, bookings.myBookings);
router.patch('/bookings/:id/cancel', protect, [mongoId('id')], validate, bookings.cancelBooking);

module.exports = router;
