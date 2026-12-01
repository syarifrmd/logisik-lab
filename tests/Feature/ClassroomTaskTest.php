<?php

use App\Models\Classroom;
use App\Models\ClassroomTask;
use App\Models\TaskSubmission;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withoutVite();
});

test('a teacher can publish a draft to students in their own classroom', function () {
    $classroom = Classroom::factory()->create();
    $student = User::factory()->for($classroom)->create();
    $otherStudent = User::factory()->for(Classroom::factory())->create();
    $teacherPage = route('admin.classrooms.tasks.index', $classroom);

    $this->actingAs($classroom->teacher)->post($teacherPage, [
        'title' => 'Catat stok fisik',
        'instructions' => 'Tambahkan satu barang dengan stok awal.',
        'module' => 'products',
        'due_date' => today()->addWeek()->toDateString(),
    ])->assertSessionHasNoErrors()->assertRedirect($teacherPage);

    $list = $this->get($teacherPage)->assertInertia(fn (Assert $page) => $page
        ->where('tasks.data.0.title', 'Catat stok fisik')
        ->where('tasks.data.0.published_at', null));

    $taskId = $list->inertiaProps('tasks.data.0.id');

    $this->actingAs($student)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
    $this->actingAs($classroom->teacher)->post(route('admin.classrooms.tasks.publish', [$classroom, $taskId]))->assertSessionHasNoErrors();
    $this->actingAs($student)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.title', 'Catat stok fisik'));
    $this->actingAs($otherStudent)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
});

test('a teacher can request a revision and approve the new attempt', function () {
    $task = ClassroomTask::factory()->published()->create(['due_date' => today()->subDay()]);
    $classroom = $task->classroom;
    $student = User::factory()->for($classroom)->create();
    $otherStudent = User::factory()->for($classroom)->create();
    $taskUrl = route('admin.classrooms.tasks.show', [$classroom, $task]);
    $submitUrl = route('practice.tasks.submit', $task);

    $this->actingAs($student)->post($submitUrl, ['note' => 'Kode KRD001.', 'attempt' => 0])->assertRedirect()->assertSessionHasNoErrors();
    $this->post($submitUrl, ['note' => 'Duplikat.', 'attempt' => 0])->assertSessionHasErrors('submission');
    $this->actingAs($otherStudent)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.submissions', []));

    $reviewPage = $this->actingAs($classroom->teacher)->get($taskUrl);
    $reviewPage->assertOk();
    $submissionId = collect($reviewPage->inertiaProps('students.data'))->firstWhere('id', $student->id)['task_submissions'][0]['id'];
    $reviewUrl = route('admin.classrooms.tasks.review', [$classroom, $task, $submissionId]);
    $this->patch($reviewUrl, ['status' => 'revision', 'attempt' => 1])->assertSessionHasErrors('feedback');
    $this->patch($reviewUrl, ['status' => 'revision', 'attempt' => 1, 'feedback' => 'Tambahkan jumlah stok.'])->assertSessionHasNoErrors();

    $this->actingAs($student)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page
        ->where('tasks.data.0.submissions.0.feedback', 'Tambahkan jumlah stok.'));
    $this->post($submitUrl, ['note' => 'Kode KRD001, stok 12.', 'attempt' => 1])->assertRedirect()->assertSessionHasNoErrors();
    $this->actingAs($classroom->teacher)->patch($reviewUrl, ['status' => 'approved', 'attempt' => 1])->assertSessionHasErrors('submission');
    $this->patch($reviewUrl, ['status' => 'revision', 'attempt' => 2, 'feedback' => 'Tulis lokasi penyimpanan.'])->assertSessionHasNoErrors();
    $this->actingAs($student)->post($submitUrl, ['note' => 'Percobaan dari tab lama.', 'attempt' => 1])->assertSessionHasErrors('submission');
    $this->post($submitUrl, ['note' => 'Kode KRD001, stok 12 di rak A.', 'attempt' => 2])->assertRedirect()->assertSessionHasNoErrors();
    $this->actingAs($classroom->teacher)->patch($reviewUrl, ['status' => 'approved', 'attempt' => 3])->assertSessionHasNoErrors();
    $this->actingAs($student)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page
        ->where('tasks.data.0.submissions.0.status', 'approved')
        ->where('tasks.data.0.submissions.0.note', 'Kode KRD001, stok 12 di rak A.'));
});

test('task pages tell browsers not to persist classroom and submission data', function () {
    $task = ClassroomTask::factory()->published()->create();
    $classroom = $task->classroom;
    $student = User::factory()->for($classroom)->create();

    $this->actingAs($classroom->teacher)->get(route('admin.classrooms.tasks.index', $classroom))->assertOk()->assertHeader('Cache-Control', 'no-store, private');
    $this->get(route('admin.classrooms.tasks.show', [$classroom, $task]))->assertOk()->assertHeader('Cache-Control', 'no-store, private');
    $this->actingAs($student)->get(route('practice.tasks.index'))->assertOk()->assertHeader('Cache-Control', 'no-store, private');
});

test('only the owner can manage a task and only current students can submit it', function () {
    $classroom = Classroom::factory()->create();
    $otherClassroom = Classroom::factory()->for($classroom->teacher, 'teacher')->create();
    $student = User::factory()->for($otherClassroom)->create();
    $task = ClassroomTask::factory()->for($classroom)->published()->create();
    $foreignTeacher = User::factory()->admin()->create();
    $taskUrl = route('admin.classrooms.tasks.show', [$classroom, $task]);

    $this->actingAs($foreignTeacher)->get($taskUrl)->assertNotFound();
    $this->actingAs($classroom->teacher)->post(route('admin.classrooms.tasks.publish', [$otherClassroom, $task]))->assertNotFound();
    $this->actingAs($student)->post(route('practice.tasks.submit', $task), ['note' => 'Belum pindah kelas.'])->assertNotFound();
    $this->post(route('admin.classrooms.tasks.store', $classroom), [])->assertForbidden();

    $submission = TaskSubmission::factory()->for($task)->create();
    $anotherTask = ClassroomTask::factory()->for($classroom)->published()->create();
    $this->actingAs($classroom->teacher)->patch(route('admin.classrooms.tasks.review', [$classroom, $anotherTask, $submission]), ['status' => 'approved', 'attempt' => 1])->assertNotFound();
    $this->post(route('admin.classrooms.students.store', $otherClassroom), ['email' => $submission->student->email])->assertSessionHasNoErrors();
    $this->patch(route('admin.classrooms.tasks.review', [$classroom, $task, $submission]), ['status' => 'approved', 'attempt' => 1])->assertNotFound();
    $this->actingAs($submission->student->fresh())->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
});

test('a draft can be edited and cannot be published with an expired deadline', function () {
    $task = ClassroomTask::factory()->create(['due_date' => today()->subDay()]);
    $classroom = $task->classroom;
    $student = User::factory()->for($classroom)->create();
    $taskUrl = route('admin.classrooms.tasks.show', [$classroom, $task]);
    $fields = ['title' => 'Catat pengiriman', 'instructions' => 'Tulis nomor resi.', 'module' => 'shipments', 'due_date' => today()->toDateString()];

    $this->actingAs($student)->post(route('practice.tasks.submit', $task), ['note' => 'Belum terbit.'])->assertNotFound();
    $this->actingAs($classroom->teacher)->post(route('admin.classrooms.tasks.publish', [$classroom, $task]))->assertSessionHasErrors('task');
    $this->patch($taskUrl, [...$fields, 'module' => 'https://example.com'])->assertSessionHasErrors('module');
    $this->patch($taskUrl, $fields)->assertRedirect()->assertSessionHasNoErrors();
    $this->post(route('admin.classrooms.tasks.publish', [$classroom, $task]))->assertRedirect()->assertSessionHasNoErrors();
    $this->patch($taskUrl, [...$fields, 'title' => 'Ubah setelah terbit'])->assertSessionHasErrors('task');
    $this->actingAs($student)->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.title', 'Catat pengiriman'));
});
