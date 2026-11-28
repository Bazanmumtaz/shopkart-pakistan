import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { getAddresses, saveAddress, deleteAddress } from '../services/dataService'
import { useAuth } from '../context/AuthContext'

export default function Addresses() {
  const [addresses, setAddresses] = useState([])
  const [form, setForm] = useState({ name: '', phone: '', address_line: '', city: '', postal_code: '' })
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { getAddresses().then(setAddresses).catch((e) => setError(e.message)) }, [])

  async function submit(e) {
    e.preventDefault()
    try {
      const list = await saveAddress(form, editing)
      setAddresses(list); setEditing(null); setForm({ name: '', phone: '', address_line: '', city: '', postal_code: '' })
    } catch (err) { setError(err.response?.data?.message || err.message) }
  }
  async function setDefault(a) {
    const list = await saveAddress({ ...a, is_default: true }, a.id)
    setAddresses(list)
  }

  if (!user) return <div><Topbar /><div className="page"><p className="muted">Please <Link to="/login">login</Link> to manage addresses.</p></div></div>
  return (
    <div>
      <Topbar />
      <div className="page">
        <h1>My Addresses</h1>
        {error && <p className="error">{error}</p>}
        <div className="grid-2">
          <div>
            {addresses.map((a) => (
              <div key={a.id} className="card">
                <div className="card-head"><h3>{a.name} {a.is_default && <span className="badge ok">Default</span>}</h3>
                  <span><button className="link-btn" onClick={() => { setEditing(a.id); setForm({ name: a.name, phone: a.phone, address_line: a.address_line, city: a.city, postal_code: a.postal_code || '' }) }}>Edit</button>
                  <button className="link-btn danger" onClick={async () => { const list = await deleteAddress(a.id); setAddresses(await getAddresses()) }}>Delete</button></span>
                </div>
                <p className="muted">{a.address_line}, {a.city} {a.postal_code}<br />{a.phone}</p>
                {!a.is_default && <button className="btn btn-outline btn-sm" onClick={() => setDefault(a)}>Set as Default</button>}
              </div>
            ))}
            {addresses.length === 0 && <p className="muted">No addresses saved yet.</p>}
          </div>
          <div className="card">
            <h2>{editing ? 'Edit Address' : 'Add New Address'}</h2>
            <form onSubmit={submit} className="form-grid" style={{ marginTop: 12 }}>
              <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
              <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></label>
              <label className="full">Address<input value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} required /></label>
              <label>City<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></label>
              <label>Postal code<input value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></label>
              <div className="form-actions">
                {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm({ name: '', phone: '', address_line: '', city: '', postal_code: '' }) }}>Cancel</button>}
                <button className="btn btn-primary" type="submit">{editing ? 'Update Address' : 'Save Address'}</button>
              </div>
            </form>
            <button className="btn btn-ghost btn-block" style={{ marginTop: 12 }} onClick={() => navigate('/checkout')}>← Back to Checkout</button>
          </div>
        </div>
      </div>
    </div>
  )
}
