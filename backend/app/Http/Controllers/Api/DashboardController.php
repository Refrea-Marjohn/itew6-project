<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DashboardController extends Controller
{
    private function has(string $table): bool
    {
        try {
            return Schema::hasTable($table);
        } catch (\Throwable) {
            return false;
        }
    }

    private function safeCount(string $table): int
    {
        if (! $this->has($table)) {
            return 0;
        }
        try {
            return (int) DB::table($table)->count();
        } catch (\Throwable) {
            return 0;
        }
    }

    public function dean(Request $request)
    {
        $totalStudents = (int) DB::table('users')->where('role', 'student')->count();
        $totalFaculty = (int) DB::table('users')->where('role', 'faculty')->count();
        $totalCourses = $this->safeCount('courses');
        $totalEvents = $this->safeCount('events');
        $totalEnrolled = $this->safeCount('enrollments');

        $recentStudents = DB::table('users')
            ->select('id', 'name', 'email', 'created_at')
            ->where('role', 'student')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        $recentFaculty = DB::table('users')
            ->select('id', 'name', 'email', 'created_at')
            ->where('role', 'faculty')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        $audit = DB::table('audit_logs')
            ->select('action', 'actor_role', 'actor_id', 'created_at')
            ->orderByDesc('created_at')
            ->limit(12)
            ->get();

        $upcomingEvents = [];
        if ($this->has('events')) {
            try {
                $upcomingEvents = DB::table('events')
                    ->select('event_id', 'event_name', 'category', 'event_date')
                    ->orderBy('event_date')
                    ->limit(8)
                    ->get();
            } catch (\Throwable) {
            }
        }

        $enrollmentStats = [];
        if ($this->has('enrollments') && $this->has('students') && $this->has('courses')) {
            try {
                $enrollmentStats = DB::table('enrollments as e')
                    ->join('students as s', 's.student_id', '=', 'e.student_id')
                    ->join('courses as c', 'c.course_id', '=', 's.course_id')
                    ->select('c.course_name', 's.year_level', DB::raw('COUNT(*) as total'))
                    ->groupBy('c.course_name', 's.year_level')
                    ->orderByDesc('total')
                    ->limit(12)
                    ->get();
            } catch (\Throwable) {
            }
        }

        return response()->json([
            'summary' => [
                'totalStudents' => $totalStudents,
                'totalFaculty' => $totalFaculty,
                'totalCourses' => $totalCourses,
                'totalEvents' => $totalEvents,
                'totalEnrolledStudents' => $totalEnrolled,
            ],
            'recentStudents' => $recentStudents,
            'recentFaculty' => $recentFaculty,
            'upcomingEvents' => $upcomingEvents,
            'enrollmentStats' => $enrollmentStats,
            'eventParticipation' => [],
            'auditLogs' => $audit,
        ]);
    }

    public function faculty(Request $request)
    {
        $user = $request->user();

        // If you have a separate faculty table, map it by user_id; fallback to user id.
        $facultyId = (int) $user->id;
        if ($this->has('faculty')) {
            try {
                $row = DB::table('faculty')->select('faculty_id')->where('user_id', $user->id)->first();
                if ($row && isset($row->faculty_id)) {
                    $facultyId = (int) $row->faculty_id;
                }
            } catch (\Throwable) {
            }
        }

        $summary = [
            'totalAssignedSubjects' => 0,
            'totalStudentsHandled' => 0,
            'upcomingClasses' => 0,
        ];

        $schedule = [];
        if ($this->has('faculty_assignments')) {
            try {
                $summary['totalAssignedSubjects'] = (int) DB::table('faculty_assignments')->where('faculty_id', $facultyId)->distinct('subject_id')->count('subject_id');
                $summary['upcomingClasses'] = (int) DB::table('faculty_assignments')->where('faculty_id', $facultyId)->count();

                if ($this->has('students')) {
                    $summary['totalStudentsHandled'] = (int) DB::table('faculty_assignments as fa')
                        ->join('students as s', 's.section_id', '=', 'fa.section_id')
                        ->where('fa.faculty_id', $facultyId)
                        ->distinct('s.student_id')
                        ->count('s.student_id');
                }

                $schedule = DB::table('faculty_assignments as fa')
                    ->leftJoin('subjects as sub', 'sub.subject_id', '=', 'fa.subject_id')
                    ->leftJoin('sections as sec', 'sec.section_id', '=', 'fa.section_id')
                    ->where('fa.faculty_id', $facultyId)
                    ->select('fa.assignment_id', 'sub.subject_code', 'sub.subject_name', 'sec.section_name', 'fa.room', 'fa.schedule_day', 'fa.start_time', 'fa.end_time', 'fa.school_year', 'fa.section_id')
                    ->orderBy('fa.schedule_day')
                    ->orderBy('fa.start_time')
                    ->limit(25)
                    ->get();
            } catch (\Throwable) {
            }
        }

        $students = [];
        if (!empty($schedule) && $this->has('students')) {
            try {
                $sectionId = (int) ($schedule[0]->section_id ?? 0);
                if ($sectionId) {
                    $students = DB::table('students')
                        ->select('student_id', 'student_number', 'first_name', 'last_name', 'year_level')
                        ->where('section_id', $sectionId)
                        ->orderBy('last_name')
                        ->limit(25)
                        ->get();
                }
            } catch (\Throwable) {
            }
        }

        return response()->json([
            'summary' => $summary,
            'schedule' => $schedule,
            'students' => $students,
        ]);
    }

    public function student(Request $request)
    {
        $user = $request->user();

        $student = null;
        if ($this->has('students')) {
            try {
                $student = DB::table('students')->where('user_id', $user->id)->first();
                if (!$student) {
                    $student = DB::table('students')->where('email', $user->email)->first();
                }
            } catch (\Throwable) {
            }
        }

        $gpa = null;
        if ($student && $this->has('student_academic_history')) {
            try {
                $gpa = DB::table('student_academic_history')
                    ->where('student_id', $student->student_id)
                    ->avg('grade');
            } catch (\Throwable) {
            }
        }

        $subjects = [];
        if ($student && $this->has('enrollments') && $this->has('subjects')) {
            try {
                $subjects = DB::table('enrollments as e')
                    ->join('subjects as sub', 'sub.subject_id', '=', 'e.subject_id')
                    ->where('e.student_id', $student->student_id)
                    ->select('sub.subject_code', 'sub.subject_name', 'sub.units')
                    ->orderBy('sub.subject_code')
                    ->limit(25)
                    ->get();
            } catch (\Throwable) {
            }
        }

        $skills = [];
        if ($student && $this->has('student_skills')) {
            try {
                $skills = DB::table('student_skills as ss')
                    ->leftJoin('skill_master as sm', 'sm.skill_id', '=', 'ss.skill_id')
                    ->where('ss.student_id', $student->student_id)
                    ->select('sm.skill_name', 'sm.skill_category', 'ss.skill_level')
                    ->orderByDesc('ss.skill_level')
                    ->limit(20)
                    ->get();
            } catch (\Throwable) {
            }
        }

        $medical = null;
        if ($student && $this->has('student_medical_history')) {
            try {
                $medical = DB::table('student_medical_history')
                    ->where('student_id', $student->student_id)
                    ->orderByDesc('last_checkup_date')
                    ->first();
            } catch (\Throwable) {
            }
        }

        $violations = [];
        if ($student && $this->has('student_violations')) {
            try {
                $violations = DB::table('student_violations')
                    ->where('student_id', $student->student_id)
                    ->orderByDesc('violation_date')
                    ->limit(10)
                    ->get();
            } catch (\Throwable) {
            }
        }

        return response()->json([
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'course' => $student->course_id ?? null,
                'yearLevel' => $student->year_level ?? null,
                'gpa' => $gpa,
                'enrollmentStatus' => $student->enrollment_status ?? null,
            ],
            'subjects' => $subjects,
            'skills' => $skills,
            'medical' => $medical,
            'violations' => $violations,
        ]);
    }

    public function search(Request $request)
    {
        $q = trim((string) $request->query('q', ''));
        // When q is empty, return a small "directory" snapshot.
        // This keeps user pages functional while still supporting search-as-you-type.
        if ($q === '') {
            $out = ['students' => [], 'faculty' => [], 'subjects' => []];

            if ($this->has('students')) {
                try {
                    $out['students'] = DB::table('students')
                        ->select('student_id', 'student_number', 'first_name', 'last_name', 'email', 'course', 'year_level', 'gpa', 'enrollment_status', 'created_at')
                        ->orderByDesc('created_at')
                        ->limit(200)
                        ->get();
                } catch (\Throwable) {
                }
            }

            if ($this->has('faculty')) {
                try {
                    $out['faculty'] = DB::table('faculty')
                        ->select('faculty_id', 'first_name', 'last_name', 'department', 'created_at')
                        ->orderByDesc('created_at')
                        ->limit(200)
                        ->get();
                } catch (\Throwable) {
                }
            }

            if ($this->has('subjects')) {
                try {
                    $out['subjects'] = DB::table('subjects')
                        ->select('subject_id', 'subject_code', 'subject_name', 'units')
                        ->orderBy('subject_code')
                        ->limit(200)
                        ->get();
                } catch (\Throwable) {
                }
            }

            return response()->json($out);
        }

        $like = '%' . $q . '%';
        $out = ['students' => [], 'faculty' => [], 'subjects' => []];

        if ($this->has('students')) {
            try {
                $out['students'] = DB::table('students')
                    ->select('student_id', 'student_number', 'first_name', 'last_name')
                    ->where('first_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('student_number', 'like', $like)
                    ->limit(10)
                    ->get();
            } catch (\Throwable) {
            }
        }

        if ($this->has('faculty')) {
            try {
                $out['faculty'] = DB::table('faculty')
                    ->select('faculty_id', 'first_name', 'last_name', 'department')
                    ->where('first_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('department', 'like', $like)
                    ->limit(10)
                    ->get();
            } catch (\Throwable) {
            }
        }

        if ($this->has('subjects')) {
            try {
                $out['subjects'] = DB::table('subjects')
                    ->select('subject_id', 'subject_code', 'subject_name', 'units')
                    ->where('subject_code', 'like', $like)
                    ->orWhere('subject_name', 'like', $like)
                    ->limit(10)
                    ->get();
            } catch (\Throwable) {
            }
        }

        return response()->json($out);
    }

    public function events(Request $request)
    {
        if (! $this->has('events')) {
            return response()->json(['items' => []]);
        }

        try {
            $items = DB::table('events')
                ->select('event_id', 'event_name', 'category', 'event_date', 'location', 'description')
                ->orderBy('event_date')
                ->limit(100)
                ->get();

            return response()->json(['items' => $items]);
        } catch (\Throwable) {
            return response()->json(['items' => []]);
        }
    }
}

