import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { setCachedUser, setToken, type Role } from './auth'

type LoginProps = {
  onLogin?: (payload: { token: string; role: Role; name: string; email: string }) => void
}

export function Login({ onLogin }: LoginProps) {
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    setError(null)
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = (await res.json()) as
        | { token: string; user: { role: string; name: string; email: string } }
        | { message?: string; errors?: Record<string, string[]> }

      if (!res.ok) {
        const msg =
          (typeof data === 'object' &&
            data &&
            'errors' in data &&
            data.errors &&
            (data.errors.email?.[0] || data.errors.password?.[0])) ||
          (typeof data === 'object' && data && 'message' in data && data.message) ||
          'Login failed.'
        setError(msg || 'Login failed.')
        return
      }

      if (!('token' in data) || !data.token) {
        setError('Login failed.')
        return
      }

      const apiRole = (data.user.role || '').toLowerCase() as Role
      setToken(data.token, rememberMe)
      setCachedUser(
        {
          id: 0,
          name: data.user.name,
          email: data.user.email,
          role: apiRole,
        },
        rememberMe,
      )

      onLogin?.({ token: data.token, role: apiRole, name: data.user.name, email: data.user.email })

      navigate(apiRole === 'dean' ? '/dean' : apiRole === 'faculty' ? '/faculty' : '/student', { replace: true })
    } catch (e) {
      setError('Network error.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="login-shell">
      <div className="login-role-stack" aria-label="Choose role">
        {([
          { key: 'dean', icon: 'D', label: 'Dean' },
          { key: 'faculty', icon: 'F', label: 'Faculty' },
          { key: 'student', icon: 'S', label: 'Student' },
        ] as const).map((item) => (
          <button
            key={item.key}
            type="button"
            className={['login-role-button', role === item.key ? 'active' : ''].join(' ')}
            onClick={() => setRole(item.key)}
          >
            <span className="login-role-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="login-role-text">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="login-overlay">
        <div className="login-card">
          <header className="login-header">
            <div className="login-logo-row">
              <img src="/logo.png" alt="CCS logo" className="login-logo" />
              <div className="login-logo-text">
                <span className="login-logo-main">CCS Comprehensive Profiling</span>
                <span className="login-logo-sub">College of Computing Studies</span>
              </div>
            </div>
            <div className="login-title">Sign in to your portal</div>
            <p className="login-subtitle">
              Dean registers faculty. Faculty registers students. Use the account given to you.
            </p>
          </header>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email">Institutional email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@ccs.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="password">Password</label>
              <div className="login-input-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="login-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="login-row">
              <label className="login-check">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <a className="login-link" href="#" onClick={(e) => e.preventDefault()}>
                Forgot password?
              </a>
            </div>

            <button type="submit" className="login-submit">
              {isSubmitting ? 'Signing in…' : `Continue as ${role === 'dean' ? 'Dean' : role === 'faculty' ? 'Faculty' : 'Student'}`}
            </button>
          </form>

          {error ? <div className="login-error">{error}</div> : null}

          <footer className="login-footer-note">
            <p>Dean accounts are created in the database. Deans create Faculty accounts. Faculty create Student accounts.</p>
          </footer>
        </div>
      </div>
    </div>
  )
}

