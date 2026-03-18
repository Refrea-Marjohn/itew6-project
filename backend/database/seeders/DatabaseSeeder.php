<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Course;
use App\Models\Section;
use App\Models\Subject;
use App\Models\Faculty;
use App\Models\Student;
use App\Models\SkillMaster;
use App\Models\Event;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call(DeanUserSeeder::class);

        // Create Faculty user
        if (!User::query()->where('email', 'faculty@ccs.edu')->exists()) {
            User::create([
                'name' => 'John Faculty',
                'email' => 'faculty@ccs.edu',
                'password' => Hash::make('password'),
                'role' => 'faculty',
            ]);
        }

        // Create Student user
        if (!User::query()->where('email', 'student@ccs.edu')->exists()) {
            User::create([
                'name' => 'Jane Student',
                'email' => 'student@ccs.edu',
                'password' => Hash::make('password'),
                'role' => 'student',
            ]);
        }

        // Create Courses
        if (Course::count() === 0) {
            $bscs = Course::create([
                'course_code' => 'BSCS',
                'course_name' => 'Bachelor of Science in Computer Science',
                'department' => 'Computer Studies',
            ]);

            $bsit = Course::create([
                'course_code' => 'BSIT',
                'course_name' => 'Bachelor of Science in Information Technology',
                'department' => 'Computer Studies',
            ]);

            // Create Sections
            Section::create([
                'section_name' => 'CS-1A',
                'course_id' => $bscs->id,
                'year_level' => 1,
            ]);

            Section::create([
                'section_name' => 'CS-2A',
                'course_id' => $bscs->id,
                'year_level' => 2,
            ]);

            // Create Subjects
            $subjects = [
                ['code' => 'CS101', 'name' => 'Introduction to Computer Science', 'units' => 3.0],
                ['code' => 'CS102', 'name' => 'Programming Fundamentals', 'units' => 4.0],
                ['code' => 'CS201', 'name' => 'Data Structures and Algorithms', 'units' => 4.0],
                ['code' => 'IT101', 'name' => 'Information Technology Fundamentals', 'units' => 3.0],
            ];

            foreach ($subjects as $subject) {
                Subject::create([
                    'subject_code' => $subject['code'],
                    'subject_name' => $subject['name'],
                    'units' => $subject['units'],
                ]);
            }

            // Create Skills
            $skills = [
                ['name' => 'Programming', 'category' => 'technical'],
                ['name' => 'Basketball', 'category' => 'sports'],
                ['name' => 'Leadership', 'category' => 'soft'],
                ['name' => 'Graphic Design', 'category' => 'creative'],
                ['name' => 'Web Development', 'category' => 'technical'],
            ];

            foreach ($skills as $skill) {
                SkillMaster::create([
                    'skill_name' => $skill['name'],
                    'skill_category' => $skill['category'],
                ]);
            }

            // Create Events
            Event::create([
                'event_name' => 'Basketball Tryouts',
                'category' => 'sports',
                'required_skill' => 'Basketball',
                'required_gpa' => 2.0,
                'event_date' => now()->addMonths(1),
                'location' => 'Gymnasium',
            ]);

            Event::create([
                'event_name' => 'Programming Contest',
                'category' => 'academic',
                'required_skill' => 'Programming',
                'required_gpa' => 2.5,
                'event_date' => now()->addMonths(2),
                'location' => 'Computer Lab',
            ]);
        }

        // Optional dev user (non-dean). Remove if you don't want it.
        if (!User::query()->where('email', 'test@example.com')->exists()) {
            User::factory()->create([
                'name' => 'Test User',
                'email' => 'test@example.com',
                'role' => 'student',
            ]);
        }
    }
}
