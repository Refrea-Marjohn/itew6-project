import { useEffect, useState } from 'react'
import { DashboardLayout } from '../../DashboardLayout'
import { apiFetch } from '../../auth'

type MePayload = { user: { id: number; name: string; email: string; role: string } }

export function StudentProfile() {
  const [me, setMe] = useState<MePayload['user'] | null>(null)
  const [dash, setDash] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'overview' | 'academic' | 'contact'>('overview')

  useEffect(() => {
    setLoading(true)
    Promise.all([apiFetch('/api/me'), apiFetch('/api/dashboard/student')])
      .then(async ([meRes, dashRes]) => {
        if (meRes.ok) {
          const json = (await meRes.json()) as MePayload
          setMe(json.user)
        }
        if (dashRes.ok) {
          setDash((await dashRes.json()) as any)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout activeKey="profile" title="Profile" subtitle="Your personal and academic information">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title-block">
            <div className="panel-title">My Profile</div>
            <div className="panel-subtitle">Account details and academic snapshot</div>
          </div>
          <button type="button" className="btn-sm btn-outline" disabled title="Profile update endpoints not yet wired">
            Request update
          </button>
        </div>

        <div className="tab-nav">
          <button className={['tab-btn', tab === 'overview' ? 'active' : ''].join(' ')} onClick={() => setTab('overview')}>
            Overview
          </button>
          <button className={['tab-btn', tab === 'academic' ? 'active' : ''].join(' ')} onClick={() => setTab('academic')}>
            Academic
          </button>
          <button className={['tab-btn', tab === 'contact' ? 'active' : ''].join(' ')} onClick={() => setTab('contact')}>
            Contact
          </button>
        </div>

        {loading ? (
          <div className="table-card">
            <div className="muted" style={{ padding: 18 }}>
              Loading…
            </div>
          </div>
        ) : tab === 'overview' ? (
          <div className="two-col">
            <div className="table-card">
              <div className="table-card-title">Account</div>
              <div className="table-card-sub">From your authenticated user record</div>
              <div className="mini-table">
                <div className="mini-row">
                  <div className="mini-main">
                    <div className="mini-title">Name</div>
                    <div className="mini-sub">{me?.name ?? '—'}</div>
                  </div>
                </div>
                <div className="mini-row">
                  <div className="mini-main">
                    <div className="mini-title">Email</div>
                    <div className="mini-sub">{me?.email ?? '—'}</div>
                  </div>
                  <div className="mini-meta">
                    <span className="badge">student</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="table-card">
              <div className="table-card-title">Academic Snapshot</div>
              <div className="table-card-sub">From the student dashboard</div>
              <div className="mini-table">
                <div className="mini-row">
                  <div className="mini-main">
                    <div className="mini-title">Course</div>
                    <div className="mini-sub">{String(dash?.profile?.course ?? '—')}</div>
                  </div>
                  <div className="mini-meta">
                    <span className="badge-soft blue">{dash?.profile?.yearLevel ?? '—'}</span>
                  </div>
                </div>
                <div className="mini-row">
                  <div className="mini-main">
                    <div className="mini-title">GPA</div>
                    <div className="mini-sub">{dash?.profile?.gpa != null ? Number(dash.profile.gpa).toFixed(2) : '—'}</div>
                  </div>
                  <div className="mini-meta">
                    <span className="badge-soft green">{dash?.profile?.enrollmentStatus ?? '—'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : tab === 'academic' ? (
          <div className="two-col">
            <div className="table-card">
              <div className="table-card-title">Enrolled Subjects</div>
              <div className="table-card-sub">Current subjects</div>
              <div className="mini-table">
                {(dash?.subjects ?? []).slice(0, 12).map((s: any) => (
                  <div key={s.subject_code ?? s.subject_name} className="mini-row">
                    <div className="mini-main">
                      <div className="mini-title">{s.subject_code ?? '—'}</div>
                      <div className="mini-sub">{s.subject_name ?? ''}</div>
                    </div>
                    <div className="mini-meta">{s.units ?? '—'}</div>
                  </div>
                ))}
                {(dash?.subjects?.length ?? 0) === 0 ? <div className="mini-empty">No enrolled subjects found.</div> : null}
              </div>
            </div>

            <div className="table-card">
              <div className="table-card-title">Skills</div>
              <div className="table-card-sub">From your profile</div>
              <div className="mini-table">
                {(dash?.skills ?? []).slice(0, 12).map((s: any, idx: number) => (
                  <div key={`${s.skill_name ?? 'skill'}-${idx}`} className="mini-row">
                    <div className="mini-main">
                      <div className="mini-title">{s.skill_name ?? '—'}</div>
                      <div className="mini-sub">{s.skill_category ?? ''}</div>
                    </div>
                    <div className="mini-meta">{s.skill_level ?? '—'}</div>
                  </div>
                ))}
                {(dash?.skills?.length ?? 0) === 0 ? <div className="mini-empty">No skills recorded yet.</div> : null}
              </div>
            </div>
          </div>
        ) : (
          <div className="table-card">
            <div className="table-card-title">Contact</div>
            <div className="table-card-sub">Contact fields can be added once the student profile table is finalized.</div>
            <div className="muted" style={{ marginTop: 10 }}>
              If you want, I can wire this to your `students` table once you confirm the columns (phone, address, emergency contact, etc.).
            </div>
          </div>
        )}
      </div>

      <aside className="side-stack">
        <div className="profile-card">
          <div className="avatar" aria-hidden="true">
            {(me?.name ?? 'U')
              .split(' ')
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase())
              .join('')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{me?.name ?? '—'}</div>
            <div style={{ fontSize: 11, color: '#6b7280' }}>{me?.email ?? '—'}</div>
          </div>
        </div>

        <div className="calendar-card">
          <div className="section-heading">At a glance</div>
          <div className="mini-list">
            <div className="mini-item">
              <span>Subjects</span>
              <span className="badge-soft blue">{(dash?.subjects?.length ?? 0).toString()}</span>
            </div>
            <div className="mini-item">
              <span>Skills</span>
              <span className="badge-soft green">{(dash?.skills?.length ?? 0).toString()}</span>
            </div>
            <div className="mini-item">
              <span>Violations</span>
              <span className="badge-soft amber">{(dash?.violations?.length ?? 0).toString()}</span>
            </div>
          </div>
        </div>
      </aside>
    </DashboardLayout>
  )
}

