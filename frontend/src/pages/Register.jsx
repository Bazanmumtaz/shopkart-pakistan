import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try { await register(name, email, password, phone); navigate('/') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="logo big" onClick={() => navigate('/')}>ShopKart<span style={{ color: '#F59E0B' }}>.pk</span></div>
        <h1>Create your account</h1>
        <p className="muted">Shop faster, track orders and save your wishlist.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ayesha Khan" /></label>
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" /></label>
          <label>Phone (optional)<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0301-2345678" /></label>
          <label>Password (min 6 characters)<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" /></label>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create Account'}</button>
        </form>
        <p className="center small">Already have an account? <Link to="/login">Login</Link></p>
      </div>
    </div>
  )
}
