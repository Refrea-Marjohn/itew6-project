import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { setCachedUser, setToken, type Role } from './auth'
import api from '../api'
import { writePageCache } from './pageCache'

type LoginProps = {
  onLogin?: (payload: { token: string; role: Role; name: string; email: string }) => void
}

export function Login({ onLogin }: LoginProps) {
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('student')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function warmDeanCache(): Promise<void> {
    try {
      const [dashboardRes, studentsRes, coursesRes, sectionsRes, facultyRes, eventsRes, searchRes] = await Promise.all([
        api.get('/api/dashboard/dean'),
        api.get('/api/students'),
        api.get('/api/courses'),
        api.get('/api/sections'),
        api.get('/api/faculty'),
        api.get('/api/events'),
        api.get('/api/search?q='),
      ])

      const dashboard = dashboardRes.data
      const students = (studentsRes.data?.students ?? []) as any[]
      const courses = (coursesRes.data?.courses ?? []) as any[]
      const sections = (sectionsRes.data?.sections ?? []) as any[]
      const faculty = (facultyRes.data?.faculty ?? []) as any[]
      const events = (eventsRes.data?.items ?? []) as any[]
      const search = searchRes.data ?? {}
      const subjects = Array.isArray(search?.subjects) ? search.subjects : []

      writePageCache('dean.dashboard', dashboard, 60_000)
      writePageCache('dean.scheduling', dashboard, 60_000)
      writePageCache('dean.students.core', { students, courses, sections }, 120_000)
      writePageCache('dean.reports.courses', courses, 300_000)
      writePageCache('dean.faculty.list', faculty, 120_000)
      writePageCache('dean.events', events, 120_000)
      writePageCache('dean.curriculum.subjects', subjects, 300_000)
    } catch {
      // Ignore prefetch errors; navigation should still proceed.
    }
  }

  async function warmFacultyCache(): Promise<void> {
    try {
      const [facultyDashRes, sectionsRes, studentsRes] = await Promise.all([
        api.get('/api/dashboard/faculty'),
        api.get('/api/sections'),
        api.get('/api/students'),
      ])

      const facultyDash = facultyDashRes.data ?? {}
      const schedule = Array.isArray(facultyDash?.schedule) ? facultyDash.schedule : []
      const students = Array.isArray(facultyDash?.students) ? facultyDash.students : []
      const sections = Array.isArray(sectionsRes.data?.sections) ? sectionsRes.data.sections : []

      const studentsForGrades = Array.isArray(studentsRes.data?.students) ? studentsRes.data.students : []

      writePageCache('faculty.dashboard', facultyDash, 60_000)
      writePageCache('faculty.schedule', schedule, 120_000)
      writePageCache('faculty.students.table', students, 120_000)
      writePageCache('faculty.sections', sections, 300_000)

      // Used by FacultyStudents (table + action options)
      writePageCache('faculty.students.core', { students, schedule, sections }, 120_000)

      // Used by FacultyGrades
      writePageCache('faculty.grades.context', { schedule, students: studentsForGrades }, 120_000)
    } catch {
      // Ignore prefetch errors; navigation should still proceed.
    }
  }

  async function warmStudentCache(): Promise<void> {
    try {
      const [studentDashRes, profileRes, eventsRes] = await Promise.all([
        api.get('/api/dashboard/student'),
        api.get('/api/students/me'),
        api.get('/api/events'),
      ])

      const dashboard = studentDashRes.data ?? {}
      const profile = profileRes.data?.student ?? null
      const events = Array.isArray(eventsRes.data?.items) ? eventsRes.data.items : []
      writePageCache('student.dashboard', dashboard, 60_000)
      if (profile) writePageCache('student.profile', profile, 120_000)
      writePageCache('student.events.upcoming', events, 120_000)
      writePageCache('student.subjects', Array.isArray(dashboard?.subjects) ? dashboard.subjects : [], 120_000)
      writePageCache('student.skills', Array.isArray(dashboard?.skills) ? dashboard.skills : [], 120_000)
    } catch {
      // Ignore prefetch errors; navigation should still proceed.
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    setError(null)
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ role, identifier, password }),
      })

      // Laravel may respond with JSON on validation errors.
      // Harden parsing so we still show a specific message (instead of "Network error.").
      let data:
        | { token: string; user: { role: string; name: string; email: string } }
        | { message?: string; errors?: Record<string, string[]> }
        | null = null
      try {
        data = (await res.json()) as any
      } catch {
        data = null
      }

      if (!res.ok) {
        const dataAny = (data ?? {}) as any
          const emailErr = dataAny?.errors?.email?.[0]
          const identifierErr = dataAny?.errors?.identifier?.[0]
        const passErr = dataAny?.errors?.password?.[0]
        const msg =
            identifierErr ||
            emailErr ||
          passErr ||
          dataAny?.message ||
          (res.status === 422 ? 'Invalid email or password.' : 'Login failed.')

        setError(String(msg))
        return
      }

      const dataAny = (data ?? {}) as any
      if (!dataAny?.token) {
        setError('Login failed.')
        return
      }

      const apiRole = (dataAny.user?.role || '').toLowerCase() as Role
      setToken(dataAny.token, rememberMe)
      setCachedUser(
        {
          id: 0,
          name: dataAny.user?.name,
          email: dataAny.user?.email,
          role: apiRole,
        },
        rememberMe,
      )

      onLogin?.({ token: dataAny.token, role: apiRole, name: dataAny.user?.name, email: dataAny.user?.email })

      if (apiRole === 'dean') {
        // Prime dean pages for faster navigation, but do NOT block redirect.
        // (If we await, the login UX becomes slow; we only need background warming.)
        void warmDeanCache()
      } else if (apiRole === 'faculty') {
        void warmFacultyCache()
      } else if (apiRole === 'student') {
        void warmStudentCache()
      }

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
              <label htmlFor="identifier">Email or ID Number</label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                placeholder={role === 'student' ? 'you@ccs.edu or 7-digit student number' : 'you@ccs.edu or 7-digit employee number'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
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
                  {showPassword ? (
                    // Eye icon (password visible)
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path
                        d="M2.5 12C2.5 12 6.5 5.5 12 5.5C17.5 5.5 21.5 12 21.5 12C21.5 12 17.5 18.5 12 18.5C6.5 18.5 2.5 12 2.5 12Z"
                        stroke="#f97316"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z"
                        stroke="#f97316"
                        strokeWidth="2"
                      />
                    </svg>
                  ) : (
                    // Eye-off icon (password hidden)
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path
                        d="M2.5 12C2.5 12 6.5 5.5 12 5.5C13.2746 5.5 14.4442 5.84689 15.5 6.36363"
                        stroke="#f97316"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M21.5 12C21.5 12 17.5 18.5 12 18.5C9.12426 18.5 6.60217 16.8319 4.83594 15.2456"
                        stroke="#f97316"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M9.88 9.88C10.52 9.24 11.5 9 12.5 9.25C13.5 9.5 14.25 10.25 14.5 11.25C14.75 12.25 14.51 13.23 13.87 13.87"
                        stroke="#f97316"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M3 3L21 21"
                        stroke="#f97316"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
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

