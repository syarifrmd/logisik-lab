<?php

namespace App\Http\Controllers\Practice;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ClassroomTask;
use App\Models\User;
use App\Services\TaskPracticeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TaskController extends Controller
{
    public function index(Request $request, TaskPracticeService $practice): Response
    {
        $student = $request->user();
        $module = $request->string('module')->toString();
        $module = in_array($module, ClassroomTask::MODULES, true) ? $module : null;

        return Inertia::render('practice/tasks/index', [
            'classroom' => $student->classroom?->only(['id', 'name']),
            'tasks' => $practice->tasksFor($student, $module)->paginate(12)->withQueryString(),
            'module' => $module,
            'focus' => $request->integer('focus'),
        ]);
    }

    public function submit(Request $request, ClassroomTask $task, TaskPracticeService $practice): RedirectResponse
    {
        $student = $request->user();
        abort_unless($task->published_at !== null && $student->classroom_id === $task->classroom_id, 404);
        $data = $request->validate([
            'note' => [$task->required_activity_count === null ? 'required' : 'nullable', 'string', 'max:2000'],
            'attempt' => ['required', 'integer', 'min:0'],
        ], attributes: ['note' => 'catatan hasil']);

        $approved = DB::transaction(function () use ($task, $student, $data, $practice): bool {
            $task = ClassroomTask::whereNotNull('published_at')->lockForUpdate()->findOrFail($task->id);
            $student = User::where('classroom_id', $task->classroom_id)->where('role', UserRole::Student)->lockForUpdate()->findOrFail($student->id);
            $submission = $task->submissions()->where('student_id', $student->id)->lockForUpdate()->first();
            $currentAttempt = $submission->attempt ?? 0;
            if ($currentAttempt !== (int) $data['attempt']) {
                throw ValidationException::withMessages(['submission' => 'Pengumpulan sudah berubah. Muat ulang tugas sebelum mengirim.']);
            }
            if ($submission !== null && $submission->status !== 'revision') {
                throw ValidationException::withMessages(['submission' => 'Tugas ini sudah dikumpulkan.']);
            }

            $required = $task->required_activity_count;
            if ($required !== null && $practice->countFor($task, $student) < $required) {
                throw ValidationException::withMessages(['submission' => 'Aktivitas praktik belum mencapai target tugas.']);
            }

            $task->submissions()->updateOrCreate(['student_id' => $student->id], [
                'note' => $data['note'] ?? '',
                'status' => $required === null ? 'submitted' : 'approved',
                'feedback' => null,
                'attempt' => $currentAttempt + 1,
                'submitted_at' => now(),
            ]);

            return $required !== null;
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => $approved ? 'Target praktik terverifikasi dan tugas langsung disetujui.' : 'Tugas berhasil dikumpulkan.']);
    }
}
