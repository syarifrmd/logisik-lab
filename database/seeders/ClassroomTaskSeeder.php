<?php

namespace Database\Seeders;

use App\Models\Classroom;
use Illuminate\Database\Seeder;

class ClassroomTaskSeeder extends Seeder
{
    public function run(): void
    {
        Classroom::whereNotNull('teacher_id')->oldest('id')->first()?->tasks()->firstOrCreate(
            ['title' => 'Catat saldo awal gudang'],
            [
                'instructions' => 'Tambahkan satu jenis barang beserta kode, satuan, harga, dan jumlah stok awal. Tulis kode barang pada saat mengumpulkan tugas.',
                'module' => 'products',
                'due_date' => today()->addWeek(),
                'published_at' => now(),
            ],
        );
    }
}
