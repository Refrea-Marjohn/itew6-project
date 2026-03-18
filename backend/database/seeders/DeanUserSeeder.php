<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DeanUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $email = env('DEFAULT_DEAN_EMAIL', 'dean@ccs.edu');
        $password = env('DEFAULT_DEAN_PASSWORD', 'password');

        $existing = \App\Models\User::query()
            ->where('email', $email)
            ->first();

        if ($existing) {
            return;
        }

        \App\Models\User::query()->create([
            'name' => 'Dean Account',
            'email' => $email,
            'role' => 'dean',
            'password' => Hash::make($password),
        ]);
    }
}
