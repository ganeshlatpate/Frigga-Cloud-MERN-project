/**
 * Integration tests. Uses TEST_MONGO_URI if set, otherwise an in-memory MongoDB
 * (mongodb-memory-server downloads a mongod binary on first run).
 */
process.env.JWT_SECRET = 'test_secret';
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Station = require('../src/models/Station');
const Charger = require('../src/models/Charger');
const User = require('../src/models/User');

let mongod;
let token;
let vehicleId;
let ccs;
let type2;

const future = (hours, minutes = 0) => new Date(Date.now() + hours * 3600e3 + minutes * 60e3).toISOString();

beforeAll(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();

  const station = await Station.create({ name: 'Test Hub', address: '1 Main St', city: 'Pune' });
  ccs = await Charger.create({ station: station._id, label: 'DC-1', connectorType: 'CCS2', powerKw: 60, pricePerKwh: 18 });
  type2 = await Charger.create({ station: station._id, label: 'AC-1', connectorType: 'Type2', powerKw: 22, pricePerKwh: 12 });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('auth', () => {
  test('rejects invalid registration', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '1' });
    expect(res.status).toBe(422);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  test('registers, hashes password, blocks duplicates', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Ganesh', email: 'g@test.com', password: 'secret1' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.password).toBeUndefined();
    const stored = await User.findOne({ email: 'g@test.com' }).select('+password');
    expect(stored.password).not.toBe('secret1');

    const dup = await request(app).post('/api/auth/register').send({ name: 'Ganesh', email: 'G@test.com', password: 'secret1' });
    expect(dup.status).toBe(409);
  });

  test('login success and failure', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'g@test.com', password: 'wrong' });
    expect(bad.status).toBe(401);
    const ok = await request(app).post('/api/auth/login').send({ email: 'g@test.com', password: 'secret1' });
    expect(ok.status).toBe(200);
    token = ok.body.token;
  });

  test('protected route needs token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(200);
  });

  test('adds a vehicle', async () => {
    const res = await request(app).post('/api/auth/vehicles').set('Authorization', `Bearer ${token}`)
      .send({ name: 'Nexon EV', plateNumber: 'mh12ab1234', connectorType: 'CCS2' });
    expect(res.status).toBe(201);
    expect(res.body.user.vehicles[0].plateNumber).toBe('MH12AB1234');
    vehicleId = res.body.user.vehicles[0]._id;
  });
});

describe('stations', () => {
  test('lists stations with chargers', async () => {
    const res = await request(app).get('/api/stations?city=pune');
    expect(res.status).toBe(200);
    expect(res.body.stations[0].chargers).toHaveLength(2);
  });
  test('invalid id returns 422, unknown returns 404', async () => {
    expect((await request(app).get('/api/stations/abc')).status).toBe(422);
    expect((await request(app).get(`/api/stations/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
  });
  test('non-admin cannot create station', async () => {
    const res = await request(app).post('/api/stations').set('Authorization', `Bearer ${token}`).send({ name: 'x', address: 'y', city: 'z' });
    expect(res.status).toBe(403);
  });
});

describe('bookings', () => {
  const auth = () => ({ Authorization: `Bearer ${token}` });
  let bookingId;

  test('creates a booking with cost estimate', async () => {
    const res = await request(app).post('/api/bookings').set(auth())
      .send({ chargerId: ccs._id, vehicleId, startTime: future(2), endTime: future(3) });
    expect(res.status).toBe(201);
    expect(res.body.booking.estimatedKwh).toBe(54);
    expect(res.body.booking.estimatedCost).toBe(972);
    bookingId = res.body.booking._id;
  });

  test('rejects overlapping booking on same charger', async () => {
    const res = await request(app).post('/api/bookings').set(auth())
      .send({ chargerId: ccs._id, vehicleId, startTime: future(2, 30), endTime: future(3, 30) });
    expect(res.status).toBe(409);
  });

  test('allows back-to-back booking', async () => {
    const res = await request(app).post('/api/bookings').set(auth())
      .send({ chargerId: ccs._id, vehicleId, startTime: future(3), endTime: future(4) });
    expect(res.status).toBe(201);
  });

  test('rejects connector mismatch', async () => {
    const res = await request(app).post('/api/bookings').set(auth())
      .send({ chargerId: type2._id, vehicleId, startTime: future(10), endTime: future(11) });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/mismatch/i);
  });

  test('rejects past or invalid slots', async () => {
    const res = await request(app).post('/api/bookings').set(auth())
      .send({ chargerId: ccs._id, vehicleId, startTime: future(-3), endTime: future(-2) });
    expect(res.status).toBe(400);
  });

  test('availability reflects bookings', async () => {
    const res = await request(app).get(`/api/stations/${ccs.station}/availability`)
      .query({ start: future(2), end: future(3) });
    const c = res.body.chargers.find((x) => x.label === 'DC-1');
    expect(c.available).toBe(false);
  });

  test('lists own bookings, cancels, then slot is free again', async () => {
    const list = await request(app).get('/api/bookings/mine').set(auth());
    expect(list.body.bookings.length).toBe(2);

    const cancel = await request(app).patch(`/api/bookings/${bookingId}/cancel`).set(auth());
    expect(cancel.status).toBe(200);
    expect(cancel.body.booking.status).toBe('cancelled');
    expect((await request(app).patch(`/api/bookings/${bookingId}/cancel`).set(auth())).status).toBe(409);

    const rebook = await request(app).post('/api/bookings').set(auth())
      .send({ chargerId: ccs._id, vehicleId, startTime: future(2), endTime: future(3) });
    expect(rebook.status).toBe(201);
  });

  test("cannot cancel another user's booking", async () => {
    const other = await request(app).post('/api/auth/register').send({ name: 'Other', email: 'o@test.com', password: 'secret1' });
    const mine = (await request(app).get('/api/bookings/mine').set(auth())).body.bookings[0];
    const res = await request(app).patch(`/api/bookings/${mine._id}/cancel`).set('Authorization', `Bearer ${other.body.token}`);
    expect(res.status).toBe(403);
  });
});
