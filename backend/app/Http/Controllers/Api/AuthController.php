<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'role' => ['required', 'in:dean,faculty,student'],
            // Can be either an email OR a 7-digit ID number.
            'identifier' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
        ]);

        $identifier = trim((string) $validated['identifier']);
        $role = (string) $validated['role'];

        $looksLikeId = preg_match('/^\d{7}$/', $identifier) === 1;
        $isNumericInput = ctype_digit($identifier);

        if ($isNumericInput && ! $looksLikeId) {
            throw ValidationException::withMessages([
                'identifier' => ['ID Number must be exactly 7 digits.'],
            ]);
        }

        if (! $looksLikeId && ! filter_var($identifier, FILTER_VALIDATE_EMAIL)) {
            throw ValidationException::withMessages([
                'identifier' => ['Invalid email format.'],
            ]);
        }

        // Route lookup depending on role + input type.
        $userQuery = \App\Models\User::query();
        if ($role === 'student') {
            if ($looksLikeId) {
                $userQuery->where('student_number', $identifier);
            } else {
                $userQuery->where('email', $identifier);
            }
        } else {
            // dean & faculty
            if ($looksLikeId) {
                $userQuery->where('employee_number', $identifier);
            } else {
                $userQuery->where('email', $identifier);
            }
        }

        $user = $userQuery->first();

        if (! $user) {
            throw ValidationException::withMessages([
                // Keep `email` key for backwards compatibility with your current frontend,
                // but also include `identifier` for the new input mode.
                'email' => ['account does not exists'],
                'identifier' => ['account does not exists'],
            ]);
        }

        if (! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => ['Incorrect password.'],
            ]);
        }

        $token = $user->createToken('web')->plainTextToken;
        Audit::log($user, 'login');

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'employee_number' => $user->employee_number,
                'student_number' => $user->student_number,
            ],
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }

    public function logout(Request $request)
    {
        Audit::log($request->user(), 'logout');
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['ok' => true]);
    }
}

