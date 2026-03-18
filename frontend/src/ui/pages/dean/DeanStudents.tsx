import { useEffect, useState } from 'react'
import { DashboardLayout } from '../../DashboardLayout'
import studentService from '../../services/studentService'
import type { Student } from '../../services/studentService'

export function DeanStudents() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    studentService.getStudents()
      .then((data) => {
        setStudents(data.students)
      })
      .catch(() => {
        setStudents([])
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout activeKey="students" title="Students" subtitle="Manage and review student records">
      <div className="table-card">
        <div className="table-card-title">Student directory</div>
        <div className="table-card-sub">All students in the system</div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Student #</th>
                <th>Course</th>
                <th>Year</th>
                <th>GPA</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.slice(0, 15).map((student) => (
                <tr key={student.id}>
                  <td>{student.last_name}, {student.first_name} {student.middle_name || ''}</td>
                  <td>{student.student_number}</td>
                  <td>{student.course?.course_name || '—'}</td>
                  <td>{student.year_level}</td>
                  <td>{student.overall_gpa || '—'}</td>
                  <td>
                    <button className="btn-sm btn-outline">View</button>
                  </td>
                </tr>
              ))}
              {!loading && !students.length ? (
                <tr>
                  <td colSpan={6} className="muted">
                    No students found. Faculty can add students through their dashboard.
                  </td>
                </tr>
              ) : null}
              {loading && (
                <tr>
                  <td colSpan={6} className="muted">
                    Loading students...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  )
}

