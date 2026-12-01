<?php

use App\Models\User;
use Database\Seeders\ClassroomSeeder;
use Database\Seeders\DatabaseSeeder;

test('classroom seeder creates its teacher and classroom idempotently', function (): void {
    $this->seed(ClassroomSeeder::class);
    $this->seed(ClassroomSeeder::class);

    $teacher = User::where('email', 'guru@gmail.com')->firstOrFail();

    expect($teacher->isAdmin())->toBeTrue();

    $this->assertDatabaseCount('classrooms', 1);
    $this->assertDatabaseHas('classrooms', [
        'teacher_id' => $teacher->id,
        'name' => 'Kelas Praktik',
    ]);
});

test('database seeder creates the classroom after its user seed', function (): void {
    $this->seed(DatabaseSeeder::class);

    $teacher = User::where('email', 'guru@gmail.com')->firstOrFail();

    $this->assertDatabaseCount('classrooms', 1);
    $this->assertDatabaseHas('classrooms', [
        'teacher_id' => $teacher->id,
        'name' => 'Kelas Praktik',
    ]);
});
