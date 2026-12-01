<?php

namespace Database\Seeders;

use App\Models\Classroom;
use Illuminate\Database\Seeder;

class ClassroomTaskSeeder extends Seeder
{
    public function run(?int $classroomId = null): void
    {
        $examples = [
            ['Latihan data barang', 'products', 'Tambahkan dua jenis barang. Isi nama, satuan, harga, dan stok awal.', 2],
            ['Latihan penerimaan', 'inbound', 'Catat satu transaksi barang masuk dari pemasok. Isi nomor dokumen dan lokasi penyimpanan.', 1],
            ['Latihan pengeluaran', 'outbound', 'Catat satu transaksi barang keluar dan lengkapi tujuan pengeluaran.', 1],
            ['Latihan pengiriman', 'shipments', 'Buat satu jadwal pengiriman dengan barang, asal, tujuan, dan moda.', 1],
            ['Latihan laporan persediaan', 'reports', 'Buka laporan stok. Tulis jumlah stok baik, stok rusak, dan satu temuan dari laporan.', null],
        ];

        Classroom::where('is_active', true)
            ->whereNotNull('teacher_id')
            ->when($classroomId, fn ($query) => $query->whereKey($classroomId))
            ->eachById(function (Classroom $classroom) use ($examples): void {
                foreach ($examples as [$title, $module, $instructions, $target]) {
                    $classroom->tasks()->firstOrCreate(['title' => $title], [
                        'module' => $module,
                        'instructions' => $instructions,
                        'required_activity_count' => $target,
                        'due_date' => today()->addWeeks(2),
                        'published_at' => now(),
                    ]);
                }
            });
    }
}
