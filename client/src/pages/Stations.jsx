import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Stations() {
  const [stations, setStations] = useState([]);
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api('/stations', { query: city ? { city } : undefined })
      .then((d) => { setStations(d.stations); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [city]);

  return (
    <>
      <div className="row between">
        <h2>Charging stations</h2>
        <input className="search" placeholder="Filter by city (e.g. Pune)" value={city} onChange={(e) => setCity(e.target.value.trim())} />
      </div>
      {error && <div className="alert error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !error && stations.length === 0 && <p className="muted">No stations found.</p>}
      <div className="grid">
        {stations.map((s) => (
          <div className="card" key={s._id}>
            <h3>{s.name}</h3>
            <p className="muted">{s.address}, {s.city}</p>
            <div className="chips">
              {s.chargers.map((c) => (
                <span className="chip" key={c._id}>{c.connectorType} · {c.powerKw} kW</span>
              ))}
            </div>
            <Link className="btn" to={`/stations/${s._id}`}>View &amp; book</Link>
          </div>
        ))}
      </div>
    </>
  );
}
