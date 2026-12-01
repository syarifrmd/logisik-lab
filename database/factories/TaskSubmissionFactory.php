<?php

namespace Database\Factories;

use App\Models\ClassroomTask;
use App\Models\TaskSubmission;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TaskSubmission> */
class TaskSubmissionFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'classroom_task_id' => ClassroomTask::factory()->published(),
            'student_id' => fn (array $attributes): int => User::factory()->create([
                'classroom_id' => ClassroomTask::whereKey($attributes['classroom_task_id'])->firstOrFail()->classroom_id,
            ])->id,
            'note' => fake()->sentence(),
            'status' => 'submitted',
            'attempt' => 1,
            'submitted_at' => now(),
        ];
    }
}
