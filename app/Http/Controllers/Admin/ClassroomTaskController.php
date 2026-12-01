<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveClassroomTaskRequest;
use App\Models\Classroom;
use App\Models\ClassroomTask;
use App\Models\TaskSubmission;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ClassroomTaskController extends Controller
{
    public function index(Request $request, Classroom $classroom): Response
    {
        $this->authorizeClassroom($request, $classroom);
        $students = $classroom->students();

        return Inertia::render('admin/classrooms/tasks', [
            'classroom' => $classroom->only(['id', 'name']),
            'studentCount' => $students->count(),
            'tasks' => $classroom->tasks()
                ->withCount(['submissions as pending_reviews_count' => fn ($query) => $query
                    ->where('status', 'submitted')
                    ->whereIn('student_id', $classroom->students()->select('users.id'))])
                ->latest('id')->paginate(15),
        ]);
    }

    public function store(SaveClassroomTaskRequest $request, Classroom $classroom): RedirectResponse
    {
        $publish = $request->boolean('publish');
        $classroom->tasks()->create([
            ...$request->safe()->except('publish'),
            'published_at' => $publish ? now() : null,
        ]);

        return to_route('admin.classrooms.tasks.index', $classroom)
            ->with('toast', ['type' => 'success', 'message' => $publish ? 'Tugas tersedia untuk siswa.' : 'Draf tugas tersimpan.']);
    }

    public function show(Request $request, Classroom $classroom, ClassroomTask $task): Response
    {
        $this->authorizeClassroom($request, $classroom);

        return Inertia::render('admin/classrooms/task', [
            'classroom' => $classroom->only(['id', 'name']),
            'task' => $task,
            'students' => $classroom->students()
                ->select(['users.id', 'users.name'])
                ->with(['taskSubmissions' => fn ($query) => $query->where('classroom_task_id', $task->id)])
                ->orderBy('name')->orderBy('id')->paginate(15),
        ]);
    }

    public function update(SaveClassroomTaskRequest $request, Classroom $classroom, ClassroomTask $task): RedirectResponse
    {
        $data = $request->safe()->except('publish');

        DB::transaction(function () use ($classroom, $task, $data): void {
            $task = $classroom->tasks()->lockForUpdate()->findOrFail($task->id);
            if ($task->published_at !== null) {
                throw ValidationException::withMessages(['task' => 'Tugas yang sudah terbit tidak dapat diubah.']);
            }
            $task->update($data);
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => 'Draf tugas diperbarui.']);
    }

    public function publish(Request $request, Classroom $classroom, ClassroomTask $task): RedirectResponse
    {
        $this->authorizeClassroom($request, $classroom);

        DB::transaction(function () use ($classroom, $task): void {
            $task = $classroom->tasks()->lockForUpdate()->findOrFail($task->id);
            if ($task->published_at !== null) {
                return;
            }
            if ($task->due_date?->isBefore(today())) {
                throw ValidationException::withMessages(['task' => 'Ubah tenggat yang sudah lewat sebelum menerbitkan tugas.']);
            }
            $task->update(['published_at' => now()]);
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => 'Tugas tersedia untuk siswa.']);
    }

    public function review(Request $request, Classroom $classroom, ClassroomTask $task, TaskSubmission $submission): RedirectResponse
    {
        $this->authorizeClassroom($request, $classroom);
        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'revision'])],
            'attempt' => ['required', 'integer', 'min:1'],
            'feedback' => ['required_if:status,revision', 'nullable', 'string', 'max:2000'],
        ], ['feedback.required_if' => 'Tulis bagian yang perlu diperbaiki.']);

        DB::transaction(function () use ($classroom, $task, $submission, $data): void {
            $task = $classroom->tasks()->whereNotNull('published_at')->lockForUpdate()->findOrFail($task->id);
            $classroom->students()->lockForUpdate()->findOrFail($submission->student_id);
            $submission = $task->submissions()->lockForUpdate()->findOrFail($submission->id);
            if ($submission->status !== 'submitted' || $submission->attempt !== (int) $data['attempt']) {
                throw ValidationException::withMessages(['submission' => 'Pengumpulan sudah berubah. Muat ulang tugas sebelum meninjau.']);
            }
            $submission->update(['status' => $data['status'], 'feedback' => $data['feedback'] ?? null]);
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => 'Tinjauan tugas tersimpan.']);
    }

    private function authorizeClassroom(Request $request, Classroom $classroom): void
    {
        abort_unless($classroom->teacher_id === $request->user()?->id, 404);
    }
}
