import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      const u = await login(email, password)
      navigate(u?.role === 'admin' ? '/admin' : '/')
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  function fill(email, password) { setEmail(email); setPassword(password) }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="logo big" onClick={() => navigate('/')}>ShopKart<span style={{ color: '#F59E0B' }}>.pk</span></div>
        <h1>Welcome back</h1>
        <p className="muted">Login to shop, track orders and manage your wishlist.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" /></label>
          <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" /></label>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
        </form>
        <div className="demo-box">
          <p><strong>Demo accounts</strong> (password: <code>Demo1234!</code>)</p>
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => fill('customer@demo.pk', 'Demo1234!')}>Fill customer — customer@demo.pk</button>
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => fill('admin@demo.pk', 'Demo1234!')}>Fill admin — admin@demo.pk</button>
          <p className="small muted">No backend? Logging in with a demo account opens Demo Mode (data stored locally).</p>
        </div>
        <p className="center small">New to ShopKart? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  )
}
