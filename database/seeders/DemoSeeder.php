<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;

class DemoSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Seeder demo hanya untuk lingkungan lokal dan pengujian.');
        }

        DB::transaction(function (): void {
            $teacher = User::firstOrCreate(['email' => 'guru.demo@example.test'], [
                'name' => 'Guru Demo',
                'password' => 'DemoLogistik2026!',
                'role' => UserRole::Admin,
                'email_verified_at' => now(),
            ]);

            $year = now()->month >= 7 ? now()->year : now()->year - 1;
            $classroom = $teacher->teachingClassrooms()->firstOrCreate([
                'name' => 'Kelas Praktik Demo',
                'academic_year' => $year.'/'.($year + 1),
            ]);

            $student = User::firstOrCreate(['email' => 'siswa.demo@example.test'], [
                'name' => 'Siswa Demo',
                'password' => 'DemoLogistik2026!',
                'classroom_id' => $classroom->id,
                'email_verified_at' => now(),
            ]);
            $student->workspace()->firstOrCreate();

            $this->callWith(ClassroomTaskSeeder::class, ['classroomId' => $classroom->id]);
        });
    }
}
