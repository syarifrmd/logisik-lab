<?php

namespace Database\Factories;

use App\Models\Classroom;
use App\Models\ClassroomTask;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ClassroomTask> */
class ClassroomTaskFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'classroom_id' => Classroom::factory(),
            'title' => fake()->sentence(4),
            'instructions' => fake()->paragraph(),
            'module' => 'products',
            'due_date' => today()->addWeek(),
        ];
    }

    public function published(): static
    {
        return $this->state(['published_at' => now()]);
    }
}
