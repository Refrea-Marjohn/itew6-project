<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\UserProvisioningController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\FacultyController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\NotificationController;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard/dean', [DashboardController::class, 'dean'])->middleware('role:dean');
    Route::get('/dashboard/faculty', [DashboardController::class, 'faculty'])->middleware('role:faculty');
    Route::get('/dashboard/student', [DashboardController::class, 'student'])->middleware('role:student');
    Route::get('/search', [DashboardController::class, 'search']);
    Route::get('/events', [DashboardController::class, 'events']);

    // Subject Management
    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store'])->middleware('role:dean');
    Route::put('/subjects/{id}', [SubjectController::class, 'update'])->middleware('role:dean');
    Route::delete('/subjects/{id}', [SubjectController::class, 'destroy'])->middleware('role:dean');

    // Student Management
    Route::get('/students', [StudentController::class, 'index']);
    Route::get('/students/{id}', [StudentController::class, 'show']);
    Route::put('/students/{id}', [StudentController::class, 'update']);
    Route::delete('/students/{id}', [StudentController::class, 'destroy'])->middleware('role:dean');

    // Faculty Management
    Route::get('/faculty', [FacultyController::class, 'index']);
    Route::post('/faculty', [UserProvisioningController::class, 'createFaculty'])->middleware('role:dean');
    Route::put('/faculty/{id}', [FacultyController::class, 'update'])->middleware('role:dean');
    Route::delete('/faculty/{id}', [FacultyController::class, 'destroy'])->middleware('role:dean');

    // Event Management
    Route::post('/events', [EventController::class, 'store'])->middleware('role:dean');
    Route::put('/events/{id}', [EventController::class, 'update'])->middleware('role:dean');
    Route::delete('/events/{id}', [EventController::class, 'destroy'])->middleware('role:dean');

    // Reports
    Route::get('/reports/enrollment', [ReportController::class, 'enrollment'])->middleware('role:dean');
    Route::get('/reports/performance', [ReportController::class, 'performance'])->middleware('role:dean');
    Route::get('/reports/export', [ReportController::class, 'export'])->middleware('role:dean');

    // Grade Entry (Faculty)
    Route::post('/grades', [FacultyController::class, 'submitGrade'])->middleware('role:faculty');
    Route::get('/grades/my-submissions', [FacultyController::class, 'myGradeSubmissions'])->middleware('role:faculty');

    // Student Registration
    Route::post('/students', [UserProvisioningController::class, 'createStudent'])->middleware('role:faculty');

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/mark-read/{id}', [NotificationController::class, 'markAsRead']);
    Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllAsRead']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'getUnreadCount']);
    Route::get('/notifications/system', [NotificationController::class, 'getSystemNotifications']);
    Route::post('/notifications/create', [NotificationController::class, 'createSystemNotification'])->middleware('role:dean');
    Route::delete('/notifications/{id}', [NotificationController::class, 'deleteNotification']);

    // Advanced Search
    Route::post('/search/advanced', [StudentController::class, 'advancedSearch']);
});

