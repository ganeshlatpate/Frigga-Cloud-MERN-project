import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const CONNECTORS = ['CCS2', 'CHAdeMO', 'Type2', 'GB/T'];

export default function Vehicles() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: '', plateNumber: '', connectorType: 'CCS2' });
  const [error, setError] = useState('');

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/auth/vehicles', { method: 'POST', body: form });
      setUser(d.user);
      setForm({ name: '', plateNumber: '', connectorType: 'CCS2' });
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    try {
      const d = await api(`/auth/vehicles/${id}`, { method: 'DELETE' });
      setUser(d.user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <h2>My vehicles</h2>
      {error && <div className="alert error">{error}</div>}
      {user.vehicles.length === 0 && <p className="muted">No vehicles yet.</p>}
      {user.vehicles.map((v) => (
        <div className="card row between" key={v._id}>
          <div><strong>{v.name}</strong> <span className="muted">{v.plateNumber}</span> <span className="chip">{v.connectorType}</span></div>
          <button className="btn small danger" onClick={() => remove(v._id)}>Remove</button>
        </div>
      ))}
      <form className="card" onSubmit={add}>
        <h3>Add a vehicle</h3>
        <div className="row">
          <label>Name<input name="name" value={form.name} onChange={onChange} required placeholder="Tata Nexon EV" /></label>
          <label>Plate<input name="plateNumber" value={form.plateNumber} onChange={onChange} required placeholder="MH12AB1234" /></label>
          <label>Connector
            <select name="connectorType" value={form.connectorType} onChange={onChange}>
              {CONNECTORS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <button className="btn">Add vehicle</button>
      </form>
    </>
  );
}
