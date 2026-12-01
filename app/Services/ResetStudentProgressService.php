<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Product;
use App\Models\ShipmentDocument;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class ResetStudentProgressService
{
    /**
     * Reset all practice data for a student while preserving their account.
     */
    public function reset(User $student, ?User $teacher = null): void
    {
        $files = DB::transaction(function () use ($student, $teacher): array {
            $student = User::where('role', UserRole::Student)
                ->when($teacher !== null, fn ($query) => $query->whereHas('classroom', fn ($classroom) => $classroom->where('teacher_id', $teacher?->id)))
                ->lockForUpdate()->findOrFail($student->id);

            $student->taskSubmissions()
                ->when($teacher !== null, fn ($query) => $query->whereHas('classroomTask', fn ($task) => $task->where('classroom_id', $student->classroom_id)))
                ->delete();

            $workspace = $student->workspace()->lockForUpdate()->first();
            if ($workspace === null) {
                return [];
            }

            $files = Product::query()
                ->where('workspace_id', $workspace->id)
                ->whereNotNull('photo_path')
                ->pluck('photo_path')
                ->all();

            $files = array_merge(
                $files,
                ShipmentDocument::query()
                    ->whereHas('shipment', fn ($query) => $query->where('workspace_id', $workspace->id))
                    ->whereNotNull('attachment_path')
                    ->pluck('attachment_path')
                    ->all(),
            );

            $workspace->delete();

            return $files;
        }, 3);

        $disk = Storage::disk('private');

        foreach (array_unique($files) as $file) {
            if ($disk->exists($file) && ! $disk->delete($file)) {
                throw new RuntimeException("Gagal menghapus berkas progres: {$file}");
            }
        }
    }
}
