<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserProvisioningController extends Controller
{
    public function createFaculty(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $faculty = User::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'role' => 'faculty',
            'password' => Hash::make($validated['password']),
        ]);

        Audit::log($request->user(), 'create_faculty', ['faculty_user_id' => $faculty->id]);

        return response()->json([
            'user' => [
                'id' => $faculty->id,
                'name' => $faculty->name,
                'email' => $faculty->email,
                'role' => $faculty->role,
            ],
        ], 201);
    }

    public function createStudent(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $student = User::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'role' => 'student',
            'password' => Hash::make($validated['password']),
        ]);

        Audit::log($request->user(), 'create_student', ['student_user_id' => $student->id]);

        return response()->json([
            'user' => [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'role' => $student->role,
            ],
        ], 201);
    }
}

