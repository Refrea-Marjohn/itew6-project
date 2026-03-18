import { useEffect, useState } from 'react'
import { DashboardLayout } from '../../DashboardLayout'
import api from '../../../api'

type Subject = {
  subject_id?: number
  subject_code: string
  subject_name: string
  units: number
  created_at?: string
}

export function DeanCurriculum() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null)
  const [formData, setFormData] = useState({
    subject_code: '',
    subject_name: '',
    units: 1
  })

  useEffect(() => {
    fetchSubjects()
  }, [])

  const fetchSubjects = () => {
    setLoading(true)
    api.get('/api/subjects')
      .then((res) => {
        setSubjects(res.data.subjects || [])
      })
      .catch(() => {
        setSubjects([])
      })
      .finally(() => setLoading(false))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (editingSubject) {
      // Update existing subject
      api.put(`/api/subjects/${editingSubject.subject_id}`, formData)
        .then(() => {
          fetchSubjects()
          setShowEditModal(false)
          setEditingSubject(null)
          resetForm()
        })
        .catch(() => {
          alert('Failed to update subject')
        })
    } else {
      // Create new subject
      api.post('/api/subjects', formData)
        .then(() => {
          fetchSubjects()
          setShowAddModal(false)
          resetForm()
        })
        .catch(() => {
          alert('Failed to create subject')
        })
    }
  }

  const handleEdit = (subject: Subject) => {
    setEditingSubject(subject)
    setFormData({
      subject_code: subject.subject_code,
      subject_name: subject.subject_name,
      units: subject.units
    })
    setShowEditModal(true)
  }

  const handleDelete = (subject: Subject) => {
    if (window.confirm(`Are you sure you want to delete ${subject.subject_name}?`)) {
      api.delete(`/api/subjects/${subject.subject_id}`)
        .then(() => {
          fetchSubjects()
        })
        .catch(() => {
          alert('Failed to delete subject')
        })
    }
  }

  const resetForm = () => {
    setFormData({
      subject_code: '',
      subject_name: '',
      units: 1
    })
  }

  return (
    <DashboardLayout activeKey="curriculum" title="Curriculum" subtitle="Manage courses, subjects, and curriculum mapping">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title-block">
            <div className="panel-title">Subject Management</div>
            <div className="panel-subtitle">Create, update, and manage subjects</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button 
              type="button" 
              className="btn-sm btn-primary"
              onClick={() => setShowAddModal(true)}
            >
              Add Subject
            </button>
            <button type="button" className="btn-sm btn-outline">
              Import
            </button>
          </div>
        </div>

        <div className="table-card">
          <div className="table-card-title">Subjects</div>
          <div className="table-card-sub">{loading ? 'Loading…' : `Showing ${subjects.length} subject(s)`}</div>
          
          {/* Search and Filter */}
          <div style={{ marginBottom: '12px', display: 'flex', gap: '8', alignItems: 'center' }}>
            <input 
              type="text" 
              className="form-input" 
              style={{ width: '200px' }}
              placeholder="Search subjects..." 
              onChange={(e) => {
                const search = e.target.value.toLowerCase()
                const filtered = subjects.filter(s => 
                  s.subject_code.toLowerCase().includes(search) ||
                  s.subject_name.toLowerCase().includes(search)
                )
                setSubjects(filtered)
              }}
            />
            <select className="form-input" style={{ width: '120px' }}>
              <option value="">All Units</option>
              <option value="1">1 Unit</option>
              <option value="2">2 Units</option>
              <option value="3">3 Units</option>
              <option value="4">4+ Units</option>
            </select>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject Name</th>
                  <th>Units</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      Loading…
                    </td>
                  </tr>
                ) : subjects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      No subjects found.
                    </td>
                  </tr>
                ) : (
                  subjects.map((subject) => (
                    <tr key={subject.subject_id}>
                      <td style={{ fontWeight: 700 }}>{subject.subject_code}</td>
                      <td>{subject.subject_name}</td>
                      <td>{subject.units}</td>
                      <td>{subject.created_at ? new Date(subject.created_at).toLocaleDateString() : '—'}</td>
                      <td>
                        <button 
                          className="btn-xs btn-outline" 
                          onClick={() => handleEdit(subject)}
                          style={{ marginRight: '4px' }}
                        >
                          Edit
                        </button>
                        <button 
                          className="btn-xs btn-outline" 
                          onClick={() => handleDelete(subject)}
                          style={{ marginRight: '4px' }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Subject Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '24px',
            borderRadius: '8px',
            width: '400px',
            boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Add New Subject</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600' }}>Subject Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.subject_code}
                  onChange={(e) => setFormData({...formData, subject_code: e.target.value.toUpperCase()})}
                  placeholder="e.g., CS101"
                  required
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600' }}>Subject Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.subject_name}
                  onChange={(e) => setFormData({...formData, subject_name: e.target.value})}
                  placeholder="e.g., Introduction to Computer Science"
                  required
                />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600' }}>Units</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.units}
                  onChange={(e) => setFormData({...formData, units: parseInt(e.target.value)})}
                  min="1"
                  max="6"
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-sm btn-outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-sm btn-primary">
                  Add Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {showEditModal && editingSubject && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '24px',
            borderRadius: '8px',
            width: '400px',
            boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Edit Subject</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600' }}>Subject Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.subject_code}
                  onChange={(e) => setFormData({...formData, subject_code: e.target.value.toUpperCase()})}
                  required
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600' }}>Subject Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.subject_name}
                  onChange={(e) => setFormData({...formData, subject_name: e.target.value})}
                  required
                />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600' }}>Units</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.units}
                  onChange={(e) => setFormData({...formData, units: parseInt(e.target.value)})}
                  min="1"
                  max="6"
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-sm btn-outline" onClick={() => {
                  setShowEditModal(false)
                  setEditingSubject(null)
                  resetForm()
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn-sm btn-primary">
                  Update Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}

