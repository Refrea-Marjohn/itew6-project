import { useEffect, useState } from 'react'
import { DashboardLayout } from '../../DashboardLayout'
import { apiFetch } from '../../auth'

export function DeanReports() {
  const [data, setData] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    apiFetch('/api/dashboard/dean')
      .then(async (res) => {
        if (!res.ok) return
        setData((await res.json()) as any)
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout activeKey="reports" title="Reports" subtitle="Generate summary and analytics reports">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title-block">
            <div className="panel-title">Reports & Analytics</div>
            <div className="panel-subtitle">High-level insights for decision making</div>
          </div>
          <button type="button" className="btn-sm btn-outline" disabled title="Export endpoint not yet wired">
            Export
          </button>
        </div>

        <div className="two-col">
          <div className="table-card">
            <div className="table-card-title">Enrollment Statistics</div>
            <div className="table-card-sub">Per course and year level</div>
            <div className="mini-table">
              {(data?.enrollmentStats ?? []).map((r: any, idx: number) => (
                <div key={`${r.course_name}-${idx}`} className="mini-row">
                  <div className="mini-main">
                    <div className="mini-title">{r.course_name ?? '—'}</div>
                    <div className="mini-sub">Year: {r.year_level ?? '—'}</div>
                  </div>
                  <div className="mini-meta">{r.total ?? 0}</div>
                </div>
              ))}
              {!loading && (data?.enrollmentStats?.length ?? 0) === 0 ? <div className="mini-empty">No enrollment data available.</div> : null}
              {loading ? <div className="mini-empty">Loading…</div> : null}
            </div>
          </div>

          <div className="table-card">
            <div className="table-card-title">System Activity</div>
            <div className="table-card-sub">Recent audit logs</div>
            <div className="mini-table">
              {(data?.auditLogs ?? []).map((a: any, idx: number) => (
                <div key={`${a.action}-${idx}`} className="mini-row">
                  <div className="mini-main">
                    <div className="mini-title">{a.action ?? '—'}</div>
                    <div className="mini-sub">{[a.actor_role, a.actor_id ? `#${a.actor_id}` : null].filter(Boolean).join(' ') || '—'}</div>
                  </div>
                  <div className="mini-meta">{a.created_at ? new Date(a.created_at).toLocaleString() : '—'}</div>
                </div>
              ))}
              {!loading && (data?.auditLogs?.length ?? 0) === 0 ? <div className="mini-empty">No activity recorded yet.</div> : null}
              {loading ? <div className="mini-empty">Loading…</div> : null}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

