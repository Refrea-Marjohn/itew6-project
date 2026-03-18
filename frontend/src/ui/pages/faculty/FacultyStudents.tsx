import { useEffect, useMemo, useState } from 'react'
import { DashboardLayout } from '../../DashboardLayout'
import { apiFetch } from '../../auth'

type Student = { student_id: number; student_number: string | null; first_name: string; last_name: string; year_level: string | null }

export function FacultyStudents() {
  const [students, setStudents] = useState<Student[]>([])
  const [schedule, setSchedule] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')

  useEffect(() => {
    setLoading(true)
    apiFetch('/api/dashboard/faculty')
      .then(async (res) => {
        if (!res.ok) return
        const json = (await res.json()) as any
        setStudents(Array.isArray(json?.students) ? json.students : [])
        setSchedule(Array.isArray(json?.schedule) ? json.schedule : [])
      })
      .finally(() => setLoading(false))
  }, [])

  const activeSection = useMemo(() => {
    const s = schedule?.[0]
    return s?.section_name ? String(s.section_name) : null
  }, [schedule])

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return students
    return students.filter((s) => {
      const name = `${s.last_name}, ${s.first_name}`.toLowerCase()
      return name.includes(t) || String(s.student_number ?? '').toLowerCase().includes(t)
    })
  }, [q, students])

  return (
    <DashboardLayout activeKey="students" title="Students" subtitle="Students in your assigned section">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title-block">
            <div className="panel-title">Student List</div>
            <div className="panel-subtitle">{activeSection ? `Section: ${activeSection}` : 'Section: —'}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <input className="form-input" style={{ width: 220 }} placeholder="Search by name or number…" value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="button" className="btn-sm btn-outline" disabled title="Export endpoint not yet wired">
              Export
            </button>
          </div>
        </div>

        <div className="table-card">
          <div className="table-card-title">Directory</div>
          <div className="table-card-sub">{loading ? 'Loading…' : `Showing ${filtered.length} of ${students.length}`}</div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student Number</th>
                  <th>Name</th>
                  <th>Year Level</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={3} className="muted">
                      Loading…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="muted">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.student_id}>
                      <td>{s.student_number ?? '—'}</td>
                      <td style={{ fontWeight: 700 }}>{`${s.last_name}, ${s.first_name}`}</td>
                      <td>
                        <span className="badge-soft blue">{s.year_level ?? '—'}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <aside className="side-stack">
        <div className="calendar-card">
          <div className="section-heading">Quick summary</div>
          <div className="mini-list">
            <div className="mini-item">
              <span>Total</span>
              <span className="badge-soft blue">{students.length}</span>
            </div>
            <div className="mini-item">
              <span>Filtered</span>
              <span className="badge-soft amber">{filtered.length}</span>
            </div>
            <div className="mini-item">
              <span>Assignments</span>
              <span className="badge-soft green">{schedule.length}</span>
            </div>
          </div>
        </div>
      </aside>
    </DashboardLayout>
  )
}

