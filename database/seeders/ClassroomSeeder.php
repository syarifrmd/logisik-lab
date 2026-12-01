<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Classroom;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClassroomSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->call(TeacherSeeder::class);

        $teacher = User::where('role', UserRole::Admin)->firstOrFail();
        $year = now()->month >= 7 ? now()->year : now()->year - 1;

        $classroom = $teacher->teachingClassrooms()->firstOrNew([
            'name' => 'Kelas Praktik',
            'academic_year' => $year.'/'.($year + 1),
        ]);

        if (! $classroom->exists) {
            $classroom->forceFill(['code' => Classroom::generateCode()]);
            $classroom->save();
        }
    }
}
