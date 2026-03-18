import { useEffect, useState } from 'react'
import { DashboardLayout } from '../../DashboardLayout'
import { apiFetch } from '../../auth'

export function DeanFaculty() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      try {
        const res = await apiFetch('/api/search?q=')
        if (!res.ok) return
        const json = (await res.json()) as any
        setItems(Array.isArray(json?.faculty) ? json.faculty : [])
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <DashboardLayout activeKey="faculty" title="Faculty" subtitle="Manage faculty accounts and assignments">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title-block">
            <div className="panel-title">Faculty Directory</div>
            <div className="panel-subtitle">Faculty list pulled from the database</div>
          </div>
          <button type="button" className="btn-sm btn-outline" disabled title="Create endpoint not yet wired">
            Add faculty
          </button>
        </div>

        <div className="table-card">
          <div className="table-card-title">Faculty</div>
          <div className="table-card-sub">{loading ? 'Loading…' : `Showing ${items.length} faculty member(s)`}</div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={2} className="muted">
                      Loading…
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="muted">
                      No faculty found.
                    </td>
                  </tr>
                ) : (
                  items.slice(0, 200).map((f) => (
                    <tr key={f.faculty_id ?? `${f.first_name}-${f.last_name}`}>
                      <td style={{ fontWeight: 700 }}>{[f.last_name, f.first_name].filter(Boolean).join(', ') || '—'}</td>
                      <td>{f.department || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

