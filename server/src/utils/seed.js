require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const Station = require('../models/Station');
const Charger = require('../models/Charger');
const Booking = require('../models/Booking');

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany({}), Station.deleteMany({}), Charger.deleteMany({}), Booking.deleteMany({})]);

  await User.create({ name: 'Admin', email: 'admin@evcharge.test', password: 'admin123', role: 'admin' });
  await User.create({
    name: 'Demo Driver',
    email: 'demo@evcharge.test',
    password: 'demo123',
    vehicles: [
      { name: 'Tata Nexon EV', plateNumber: 'MH12AB1234', connectorType: 'CCS2' },
      { name: 'MG ZS EV', plateNumber: 'MH14CD5678', connectorType: 'CCS2' },
    ],
  });

  const data = [
    { name: 'Hinjewadi Fast Hub', address: 'Phase 1, Hinjewadi', city: 'Pune', location: { lat: 18.5912, lng: 73.7389 }, amenities: ['Cafe', 'Restroom', 'Wi-Fi'],
      chargers: [['DC-1', 'CCS2', 60, 18], ['DC-2', 'CCS2', 120, 22], ['AC-1', 'Type2', 22, 12]] },
    { name: 'Koregaon Park Charge Point', address: 'North Main Road, Koregaon Park', city: 'Pune', location: { lat: 18.5362, lng: 73.8939 }, amenities: ['Parking', 'Cafe'],
      chargers: [['DC-1', 'CCS2', 50, 17], ['DC-2', 'CHAdeMO', 50, 17]] },
    { name: 'BKC Supercharge', address: 'Bandra Kurla Complex', city: 'Mumbai', location: { lat: 19.0669, lng: 72.8697 }, amenities: ['Mall', 'Restroom'],
      chargers: [['DC-1', 'CCS2', 150, 24], ['AC-1', 'Type2', 11, 10]] },
  ];
  for (const { chargers, ...s } of data) {
    const station = await Station.create(s);
    await Charger.insertMany(chargers.map(([label, connectorType, powerKw, pricePerKwh]) => ({ station: station._id, label, connectorType, powerKw, pricePerKwh })));
  }
  console.log('Seeded. Demo login: demo@evcharge.test / demo123  |  Admin: admin@evcharge.test / admin123');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
