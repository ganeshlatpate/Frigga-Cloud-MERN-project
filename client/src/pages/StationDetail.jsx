import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

// <input type="datetime-local"> value for a Date, in local time
const toLocalInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function StationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [station, setStation] = useState(null);
  const [chargers, setChargers] = useState([]);
  const [start, setStart] = useState(() => { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); return toLocalInput(d); });
  const [duration, setDuration] = useState(60);
  const [vehicleId, setVehicleId] = useState('');
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const startDate = useMemo(() => new Date(start), [start]);
  const endDate = useMemo(() => new Date(startDate.getTime() + duration * 60000), [startDate, duration]);
  const validRange = !Number.isNaN(startDate.getTime());

  useEffect(() => {
    api(`/stations/${id}`).then((d) => setStation(d.station)).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!validRange) return;
    api(`/stations/${id}/availability`, { query: { start: startDate.toISOString(), end: endDate.toISOString() } })
      .then((d) => { setChargers(d.chargers); setSelected(''); })
      .catch((e) => setError(e.message));
  }, [id, startDate, endDate, validRange]);

  useEffect(() => {
    if (user?.vehicles?.length && !vehicleId) setVehicleId(user.vehicles[0]._id);
  }, [user, vehicleId]);

  const vehicle = user?.vehicles?.find((v) => v._id === vehicleId);
  const charger = chargers.find((c) => c._id === selected);
  const kwh = charger ? Math.round(charger.powerKw * (duration / 60) * 0.9 * 100) / 100 : 0;
  const cost = charger ? Math.round(kwh * charger.pricePerKwh * 100) / 100 : 0;

  const book = async () => {
    setError('');
    setBusy(true);
    try {
      await api('/bookings', { method: 'POST', body: { chargerId: selected, vehicleId, startTime: startDate.toISOString(), endTime: endDate.toISOString() } });
      navigate('/bookings', { state: { success: 'Booking confirmed!' } });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!station) return error ? <div className="alert error">{error}</div> : <p className="muted">Loading…</p>;

  return (
    <>
      <Link to="/" className="muted">← All stations</Link>
      <h2>{station.name}</h2>
      <p className="muted">{station.address}, {station.city}</p>
      {station.amenities?.length > 0 && <div className="chips">{station.amenities.map((a) => <span className="chip" key={a}>{a}</span>)}</div>}

      <div className="card">
        <h3>1. Choose time</h3>
        <div className="row">
          <label>Start<input type="datetime-local" value={start} min={toLocalInput(new Date())} onChange={(e) => setStart(e.target.value)} /></label>
          <label>Duration
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {[15, 30, 45, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} h`}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        <h3>2. Choose charger</h3>
        {!user && <div className="alert">Please <Link to="/login" state={{ from: `/stations/${id}` }}>login</Link> to book.</div>}
        {user && user.vehicles.length === 0 && <div className="alert">Add a vehicle in <Link to="/vehicles">My Vehicles</Link> before booking.</div>}
        {user && user.vehicles.length > 0 && (
          <label>Vehicle
            <select value={vehicleId} onChange={(e) => { setVehicleId(e.target.value); setSelected(''); }}>
              {user.vehicles.map((v) => <option key={v._id} value={v._id}>{v.name} ({v.plateNumber}) – {v.connectorType}</option>)}
            </select>
          </label>
        )}
        <div className="grid">
          {chargers.map((c) => {
            const compatible = !vehicle || vehicle.connectorType === c.connectorType;
            const disabled = !c.available || !compatible;
            return (
              <button
                key={c._id}
                disabled={disabled}
                className={`charger ${selected === c._id ? 'selected' : ''}`}
                onClick={() => setSelected(c._id)}
              >
                <strong>{c.label}</strong>
                <span>{c.connectorType} · {c.powerKw} kW</span>
                <span>₹{c.pricePerKwh}/kWh</span>
                <em>{!c.available ? 'Booked / unavailable' : !compatible ? 'Incompatible connector' : 'Available'}</em>
              </button>
            );
          })}
        </div>
      </div>

      {charger && (
        <div className="card">
          <h3>3. Confirm</h3>
          <p>{charger.label} · {startDate.toLocaleString()} → {endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          <p>Estimated energy: <strong>{kwh} kWh</strong> · Estimated cost: <strong>₹{cost}</strong></p>
          {error && <div className="alert error">{error}</div>}
          <button className="btn" onClick={book} disabled={busy || !user || !vehicleId}>{busy ? 'Booking…' : 'Confirm booking'}</button>
        </div>
      )}
      {!charger && error && <div className="alert error">{error}</div>}
    </>
  );
}
