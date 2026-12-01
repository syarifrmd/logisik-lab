<?php

namespace Database\Seeders;

use App\Models\ClassroomTask;
use Illuminate\Database\Seeder;

class TaskSubmissionSeeder extends Seeder
{
    public function run(): void
    {
        $task = ClassroomTask::whereIn('title', ['Latihan laporan persediaan', 'Catat saldo awal gudang'])
            ->whereNull('required_activity_count')
            ->whereNotNull('published_at')
            ->oldest('id')->first();
        $student = $task?->classroom->students()->oldest('id')->first();

        if ($task !== null && $student !== null) {
            $task->submissions()->firstOrCreate(['student_id' => $student->id], [
                'note' => $task->module === 'reports'
                    ? 'Contoh catatan laporan. Stok baik 12 unit dan stok rusak 2 unit.'
                    : 'Barang contoh sudah dicatat dengan satuan unit.',
                'status' => 'submitted',
                'attempt' => 1,
                'submitted_at' => now(),
            ]);
        }
    }
}
