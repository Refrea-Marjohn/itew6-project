import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { apiFetch, clearToken, fetchMe, getCachedUser, type Role } from './auth'

type SidebarItem = { key: string; label: string; to: string; icon: string }

function roleToSidebar(role: Role): SidebarItem[] {
  if (role === 'dean') {
    return [
      { key: 'dashboard', label: 'Dashboard', to: '/dean', icon: '▦' },
      { key: 'students', label: 'Students', to: '/dean/students', icon: '▣' },
      { key: 'faculty', label: 'Faculty', to: '/dean/faculty', icon: '✦' },
      { key: 'curriculum', label: 'Curriculum', to: '/dean/curriculum', icon: '☰' },
      { key: 'scheduling', label: 'Scheduling', to: '/dean/scheduling', icon: '⏱' },
      { key: 'events', label: 'Events', to: '/dean/events', icon: '◷' },
      { key: 'reports', label: 'Reports', to: '/dean/reports', icon: '⬚' },
    ]
  }
  if (role === 'faculty') {
    return [
      { key: 'dashboard', label: 'Dashboard', to: '/faculty', icon: '▦' },
      { key: 'classes', label: 'My Classes', to: '/faculty/classes', icon: '▣' },
      { key: 'students', label: 'Students', to: '/faculty/students', icon: '✦' },
      { key: 'grades', label: 'Grade Entry', to: '/faculty/grades', icon: '⬚' },
      { key: 'schedule', label: 'Schedule', to: '/faculty/schedule', icon: '⏱' },
    ]
  }
  return [
    { key: 'dashboard', label: 'Dashboard', to: '/student', icon: '▦' },
    { key: 'profile', label: 'Profile', to: '/student/profile', icon: '▣' },
    { key: 'subjects', label: 'Subjects', to: '/student/subjects', icon: '✦' },
    { key: 'events', label: 'Events', to: '/student/events', icon: '◷' },
    { key: 'skills', label: 'Skills', to: '/student/skills', icon: '⬚' },
  ]
}

export function DashboardLayout({
  activeKey,
  title,
  subtitle,
  children,
}: {
  activeKey: string
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  const navigate = useNavigate()
  const [me, setMe] = useState<{ name: string; email: string; role: Role } | null>(() => {
    const u = getCachedUser()
    return u ? { name: u.name, email: u.email, role: u.role } : null
  })
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState<{ students: any[]; faculty: any[]; subjects: any[] } | null>(null)

  useEffect(() => {
    if (me) return
    fetchMe().then((m) => setMe(m?.user ?? null))
  }, [])

  const sidebar = useMemo(() => (me ? roleToSidebar(me.role) : []), [me])

  useEffect(() => {
    if (!q.trim()) {
      setSearch(null)
      return
    }
    const t = setTimeout(async () => {
      const res = await apiFetch(`/api/search?q=${encodeURIComponent(q.trim())}`)
      if (!res.ok) return
      setSearch((await res.json()) as any)
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand brand-only">
          <img className="brand-image" src="/logo.png" alt="CCS logo" />
          <span className="brand-college">College Computing Studies</span>
        </div>

        <nav className="nav">
          <div className="nav-label">Menu</div>
          {sidebar.map((item) => (
            <Link key={item.key} to={item.to} className={['nav-item', activeKey === item.key ? 'active' : ''].join(' ')}>
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="nav-title">{item.label}</span>
              <span className="nav-pill-dot" />
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-profile">
            <div className="sidebar-profile-avatar" aria-hidden="true">
              {(me?.name || 'U')
                .split(' ')
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase())
                .join('')}
            </div>
            <div className="sidebar-profile-meta">
              <div className="sidebar-profile-name">{me?.name ?? '—'}</div>
              <div className="sidebar-profile-sub">{me?.role ?? '—'}</div>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout"
            onClick={async () => {
              try {
                await apiFetch('/api/logout', { method: 'POST' })
              } finally {
                clearToken()
                navigate('/login', { replace: true })
              }
            }}
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="main-header">
          <div className="page-title-block">
            <div className="page-kicker">Welcome, {me?.name ?? '…'}</div>
            <div className="page-title">{title}</div>
            {subtitle ? <div className="page-kicker">{subtitle}</div> : null}
          </div>

          <div className="search-role-row" style={{ position: 'relative' }}>
            <div className="search-input">
              <span className="search-input-icon" aria-hidden="true">
                ⌕
              </span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                placeholder="Search student, faculty, subject..."
              />
            </div>

            {searchOpen && q.trim() && search ? (
              <div className="search-popover">
                <div className="search-popover-grid">
                  <div>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>Students</div>
                    {(search.students || []).slice(0, 5).map((s: any) => (
                      <div key={s.student_id} className="search-popover-card">
                        <div className="search-popover-title">{(s.last_name || '') + ', ' + (s.first_name || '')}</div>
                        <div className="search-popover-sub">{s.student_number || ''}</div>
                      </div>
                    ))}
                    {!search.students?.length ? <div style={{ color: '#6b7280' }}>No matches</div> : null}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>Faculty</div>
                    {(search.faculty || []).slice(0, 5).map((f: any) => (
                      <div key={f.faculty_id} className="search-popover-card">
                        <div className="search-popover-title">{(f.last_name || '') + ', ' + (f.first_name || '')}</div>
                        <div className="search-popover-sub">{f.department || ''}</div>
                      </div>
                    ))}
                    {!search.faculty?.length ? <div style={{ color: '#6b7280' }}>No matches</div> : null}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>Subjects</div>
                    {(search.subjects || []).slice(0, 5).map((s: any) => (
                      <div key={s.subject_id} className="search-popover-card">
                        <div className="search-popover-title">{s.subject_code || ''}</div>
                        <div className="search-popover-sub">{s.subject_name || ''}</div>
                      </div>
                    ))}
                    {!search.subjects?.length ? <div style={{ color: '#6b7280' }}>No matches</div> : null}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="profile-strip">
              <div className="avatar" aria-hidden="true">
                {(me?.name || 'U')
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase())
                  .join('')}
              </div>
              <div className="profile-meta">
                <div className="profile-name">{me?.name ?? '—'}</div>
                <div className="profile-role">{me?.role ?? '—'}</div>
              </div>
            </div>
          </div>
        </header>

        <section className="layout">{children}</section>
      </main>
    </div>
  )
}

