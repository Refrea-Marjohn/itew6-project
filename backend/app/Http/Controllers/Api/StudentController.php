<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;

class StudentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Student::with(['course', 'section', 'skills.skill']);

        if ($request->has('course_id')) {
            $query->where('course_id', $request->course_id);
        }

        if ($request->has('year_level')) {
            $query->where('year_level', $request->year_level);
        }

        if ($request->has('skill')) {
            $query->whereHas('skills.skill', function ($q) use ($request) {
                $q->where('skill_name', 'like', '%' . $request->skill . '%');
            });
        }

        if ($request->has('min_gpa')) {
            $query->where('overall_gpa', '>=', $request->min_gpa);
        }

        if ($request->has('no_violations')) {
            $query->whereDoesntHave('violations', function ($q) {
                $q->where('severity_level', 'major');
            });
        }

        $students = $query->get();

        return response()->json([
            'students' => $students
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_number' => 'required|string|unique:students,student_number',
            'first_name' => 'required|string',
            'middle_name' => 'nullable|string',
            'last_name' => 'required|string',
            'gender' => 'required|in:male,female,other',
            'birthdate' => 'required|date',
            'email' => 'required|email|unique:students,email',
            'contact_number' => 'required|string',
            'guardian_name' => 'required|string',
            'guardian_contact' => 'required|string',
            'height' => 'nullable|numeric|min:0',
            'weight' => 'nullable|numeric|min:0',
            'course_id' => 'required|exists:courses,id',
            'section_id' => 'required|exists:sections,id',
            'year_level' => 'required|integer|min:1|max:5',
            'overall_gpa' => 'nullable|numeric|min:0|max:5',
        ]);

        $student = Student::create($validated);

        return response()->json([
            'message' => 'Student created successfully',
            'student' => $student->load(['course', 'section'])
        ], 201);
    }

    public function show(Student $student): JsonResponse
    {
        $student->load([
            'course',
            'section',
            'skills.skill',
            'affiliations',
            'violations',
            'medicalHistory',
            'academicHistory.subject',
            'nonAcademicHistory.event'
        ]);

        return response()->json(['student' => $student]);
    }

    public function update(Request $request, Student $student): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email|unique:students,email,' . $student->id,
            'contact_number' => 'required|string',
            'overall_gpa' => 'nullable|numeric|min:0|max:5',
        ]);

        $student->update($validated);

        return response()->json([
            'message' => 'Student updated successfully',
            'student' => $student->fresh()
        ]);
    }

    public function advancedSearch(Request $request): JsonResponse
    {
        $query = Student::with(['course', 'skills.skill', 'affiliations', 'violations']);

        // Complex search conditions
        if ($request->name) {
            $names = explode(' ', $request->name);
            $query->where(function ($q) use ($names) {
                foreach ($names as $name) {
                    $q->orWhere('first_name', 'like', "%{$name}%")
                      ->orWhere('last_name', 'like', "%{$name}%");
                }
            });
        }

        // Multiple skill filter
        if ($request->skills && is_array($request->skills)) {
            $query->whereHas('skills.skill', function ($q) use ($request) {
                $q->whereIn('skill_name', $request->skills);
            });
        }

        // Date range for violations
        if ($request->no_violations_from) {
            $query->whereDoesntHave('violations')
                  ->orWhereHas('violations', function ($q) use ($request) {
                      $q->where('violation_date', '<', $request->no_violations_from);
                  });
        }

        // Performance filters
        if ($request->top_performers) {
            $query->where('overall_gpa', '>=', 3.0)
                  ->orderBy('overall_gpa', 'desc');
        }

        // Event participation
        if ($request->event_participation) {
            $query->whereHas('affiliations', function ($q) use ($request) {
                $q->where('organization_name', 'like', "%{$request->event_participation}%");
            });
        }

        // Basketball tryout qualifications
        if ($request->basketball_qualification) {
            $query->whereHas('skills.skill', function ($q) {
                    $q->where('skill_name', 'like', '%basketball%');
                })
                ->where('height', '>=', $request->min_height ?? 170)
                ->whereDoesntHave('violations', function ($q) {
                    $q->where('severity_level', 'major');
                });
        }

        // Programming contest qualifications
        if ($request->programming_contest) {
            $query->whereHas('skills.skill', function ($q) {
                    $q->where('skill_name', 'like', '%programming%');
                })
                ->where('overall_gpa', '>=', $request->min_gpa ?? 2.0);
        }

        $students = $query->orderBy('last_name', 'asc')
            ->paginate($request->limit ?? 100);

        return response()->json([
            'students' => $students->items(),
            'filters_applied' => $request->all(),
            'pagination' => [
                'current_page' => $students->currentPage(),
                'total' => $students->total(),
            ]
        ]);
    }

    public function destroy(Student $student): JsonResponse
    {
        $studentNumber = $student->student_number;
        $student->delete();

        return response()->json(['message' => 'Student deleted successfully']);
    }
}
