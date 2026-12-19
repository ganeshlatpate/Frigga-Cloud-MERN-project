import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api';

export default function MyBookings() {
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.success || '');

  const load = useCallback(() => {
    api('/bookings/mine')
      .then((d) => setBookings(d.bookings))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    setError(''); setSuccess('');
    try {
      await api(`/bookings/${id}/cancel`, { method: 'PATCH' });
      setSuccess('Booking cancelled.');
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const fmt = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <>
      <h2>My bookings</h2>
      {success && <div className="alert success">{success}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && bookings.length === 0 && <p className="muted">No bookings yet. Find a station and book a charger.</p>}
      {bookings.map((b) => (
        <div className="card row between" key={b._id}>
          <div>
            <h3>{b.station?.name} <span className={`badge ${b.status}`}>{b.status}</span></h3>
            <p className="muted">{b.charger?.label} ({b.charger?.connectorType}, {b.charger?.powerKw} kW) · {b.vehicleName} [{b.plateNumber}]</p>
            <p>{fmt(b.startTime)} → {fmt(b.endTime)}</p>
            <p>~{b.estimatedKwh} kWh · ₹{b.estimatedCost}</p>
          </div>
          {b.status === 'confirmed' && new Date(b.startTime) > new Date() && (
            <button className="btn small danger" onClick={() => cancel(b._id)}>Cancel</button>
          )}
        </div>
      ))}
    </>
  );
}
