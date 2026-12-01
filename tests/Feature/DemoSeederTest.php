<?php

use App\Models\Classroom;
use Database\Seeders\DemoSeeder;
use Inertia\Testing\AssertableInertia as Assert;

test('the demo seeder provides two working accounts and five unsubmitted tasks without duplicates', function (): void {
    $this->withoutVite();
    $otherClassroom = Classroom::factory()->create();

    $this->seed(DemoSeeder::class);
    $this->seed(DemoSeeder::class);

    expect($otherClassroom->tasks()->count())->toBe(0);
    $classroom = Classroom::where('name', 'Kelas Praktik Demo')->sole();
    $this->assertDatabaseCount('users', 3);
    $this->assertDatabaseCount('classrooms', 2);
    $this->assertDatabaseCount('practice_workspaces', 1);
    $this->assertDatabaseCount('classroom_tasks', 5);
    $this->assertDatabaseCount('task_submissions', 0);

    $this->post(route('login.store'), [
        'email' => 'guru.demo@example.test',
        'password' => 'DemoLogistik2026!',
    ])->assertRedirect(route('admin.dashboard', absolute: false));
    $this->get(route('admin.classrooms.tasks.index', $classroom))->assertInertia(fn (Assert $page) => $page
        ->where('studentCount', 1)
        ->has('tasks.data', 5));
    $this->post(route('logout'))->assertRedirect();

    $this->post(route('login.store'), [
        'email' => 'siswa.demo@example.test',
        'password' => 'DemoLogistik2026!',
    ])->assertRedirect(route('practice.home', absolute: false));
    $this->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page
        ->where('classroom.id', $classroom->id)
        ->has('tasks.data', 5)
        ->where('tasks.data.0.submissions', []));
});
