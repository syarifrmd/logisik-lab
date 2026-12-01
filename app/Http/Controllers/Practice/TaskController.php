<?php

namespace App\Http\Controllers\Practice;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ClassroomTask;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TaskController extends Controller
{
    public function index(Request $request): Response
    {
        $student = $request->user();
        $tasks = ClassroomTask::query()
            ->where('classroom_id', $student->classroom_id)
            ->whereNotNull('published_at')
            ->with(['submissions' => fn ($query) => $query->where('student_id', $student->id)])
            ->latest('published_at')->orderByDesc('id')
            ->paginate(12);

        return Inertia::render('practice/tasks/index', [
            'classroom' => $student->classroom?->only(['id', 'name']),
            'tasks' => $tasks,
        ]);
    }

    public function submit(Request $request, ClassroomTask $task): RedirectResponse
    {
        $student = $request->user();
        abort_unless($task->published_at !== null && $student->classroom_id === $task->classroom_id, 404);
        $data = $request->validate([
            'note' => ['required', 'string', 'max:2000'],
            'attempt' => ['required', 'integer', 'min:0'],
        ], attributes: ['note' => 'catatan hasil']);

        DB::transaction(function () use ($task, $student, $data): void {
            $task = ClassroomTask::whereNotNull('published_at')->lockForUpdate()->findOrFail($task->id);
            User::where('classroom_id', $task->classroom_id)->where('role', UserRole::Student)->lockForUpdate()->findOrFail($student->id);
            $submission = $task->submissions()->where('student_id', $student->id)->lockForUpdate()->first();
            $currentAttempt = $submission->attempt ?? 0;
            if ($currentAttempt !== (int) $data['attempt']) {
                throw ValidationException::withMessages(['submission' => 'Pengumpulan sudah berubah. Muat ulang tugas sebelum mengirim.']);
            }
            if ($submission !== null && $submission->status !== 'revision') {
                throw ValidationException::withMessages(['submission' => 'Tugas ini sudah dikumpulkan.']);
            }

            $task->submissions()->updateOrCreate(['student_id' => $student->id], [
                'note' => $data['note'],
                'status' => 'submitted',
                'feedback' => null,
                'attempt' => $currentAttempt + 1,
                'submitted_at' => now(),
            ]);
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => 'Tugas berhasil dikumpulkan.']);
    }
}
