<?php

namespace Database\Seeders;

use App\Models\ClassroomTask;
use Illuminate\Database\Seeder;

class TaskSubmissionSeeder extends Seeder
{
    public function run(): void
    {
        $task = ClassroomTask::where('title', 'Catat saldo awal gudang')->whereNotNull('published_at')->oldest('id')->first();
        $student = $task?->classroom->students()->oldest('id')->first();

        if ($task !== null && $student !== null) {
            $task->submissions()->firstOrCreate(['student_id' => $student->id], [
                'note' => 'Barang contoh sudah dicatat dengan satuan unit.',
                'status' => 'submitted',
                'attempt' => 1,
                'submitted_at' => now(),
            ]);
        }
    }
}
