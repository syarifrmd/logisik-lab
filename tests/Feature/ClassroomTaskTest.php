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
    $teacherPage = "/admin/kelas/{$classroom->id}/tugas";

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

    $this->actingAs($student)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
    $this->actingAs($classroom->teacher)->post("$teacherPage/$taskId/terbitkan")->assertSessionHasNoErrors();
    $this->actingAs($student)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.title', 'Catat stok fisik'));
    $this->actingAs($otherStudent)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
});

test('a teacher can request a revision and approve the new attempt', function () {
    $task = ClassroomTask::factory()->published()->create(['due_date' => today()->subDay()]);
    $classroom = $task->classroom;
    $student = User::factory()->for($classroom)->create();
    $otherStudent = User::factory()->for($classroom)->create();
    $taskUrl = "/admin/kelas/{$classroom->id}/tugas/{$task->id}";
    $submitUrl = "/praktik/tugas/{$task->id}/kumpulkan";

    $this->actingAs($student)->post($submitUrl, ['note' => 'Kode KRD001.'])->assertRedirect()->assertSessionHasNoErrors();
    $this->post($submitUrl, ['note' => 'Duplikat.'])->assertSessionHasErrors('submission');
    $this->actingAs($otherStudent)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.submissions', []));

    $reviewPage = $this->actingAs($classroom->teacher)->get($taskUrl);
    $reviewPage->assertOk();
    $submissionId = collect($reviewPage->inertiaProps('students.data'))->firstWhere('id', $student->id)['task_submissions'][0]['id'];
    $reviewUrl = "$taskUrl/pengumpulan/$submissionId";
    $this->patch($reviewUrl, ['status' => 'revision', 'attempt' => 1])->assertSessionHasErrors('feedback');
    $this->patch($reviewUrl, ['status' => 'revision', 'attempt' => 1, 'feedback' => 'Tambahkan jumlah stok.'])->assertSessionHasNoErrors();

    $this->actingAs($student)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page
        ->where('tasks.data.0.submissions.0.feedback', 'Tambahkan jumlah stok.'));
    $this->post($submitUrl, ['note' => 'Kode KRD001, stok 12.'])->assertRedirect()->assertSessionHasNoErrors();
    $this->actingAs($classroom->teacher)->patch($reviewUrl, ['status' => 'approved', 'attempt' => 1])->assertSessionHasErrors('submission');
    $this->patch($reviewUrl, ['status' => 'approved', 'attempt' => 2])->assertSessionHasNoErrors();
    $this->actingAs($student)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page
        ->where('tasks.data.0.submissions.0.status', 'approved')
        ->where('tasks.data.0.submissions.0.note', 'Kode KRD001, stok 12.'));
});

test('only the owner can manage a task and only current students can submit it', function () {
    $classroom = Classroom::factory()->create();
    $otherClassroom = Classroom::factory()->for($classroom->teacher, 'teacher')->create();
    $student = User::factory()->for($otherClassroom)->create();
    $task = ClassroomTask::factory()->for($classroom)->published()->create();
    $foreignTeacher = User::factory()->admin()->create();
    $taskUrl = "/admin/kelas/{$classroom->id}/tugas/{$task->id}";

    $this->actingAs($foreignTeacher)->get($taskUrl)->assertNotFound();
    $this->actingAs($classroom->teacher)->post("/admin/kelas/{$otherClassroom->id}/tugas/{$task->id}/terbitkan")->assertNotFound();
    $this->actingAs($student)->post("/praktik/tugas/{$task->id}/kumpulkan", ['note' => 'Belum pindah kelas.'])->assertNotFound();

    $submission = TaskSubmission::factory()->for($task)->create();
    $this->actingAs($classroom->teacher)->post("/admin/kelas/{$otherClassroom->id}/siswa", ['email' => $submission->student->email])->assertSessionHasNoErrors();
    $this->patch("$taskUrl/pengumpulan/{$submission->id}", ['status' => 'approved', 'attempt' => 1])->assertNotFound();
    $this->actingAs($submission->student->fresh())->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
});

test('a draft can be edited and cannot be published with an expired deadline', function () {
    $task = ClassroomTask::factory()->create(['due_date' => today()->subDay()]);
    $classroom = $task->classroom;
    $student = User::factory()->for($classroom)->create();
    $taskUrl = "/admin/kelas/{$classroom->id}/tugas/{$task->id}";
    $fields = ['title' => 'Catat pengiriman', 'instructions' => 'Tulis nomor resi.', 'module' => 'shipments', 'due_date' => today()->toDateString()];

    $this->actingAs($student)->post("/praktik/tugas/{$task->id}/kumpulkan", ['note' => 'Belum terbit.'])->assertNotFound();
    $this->actingAs($classroom->teacher)->post("$taskUrl/terbitkan")->assertSessionHasErrors('task');
    $this->patch($taskUrl, [...$fields, 'module' => 'https://example.com'])->assertSessionHasErrors('module');
    $this->patch($taskUrl, $fields)->assertRedirect()->assertSessionHasNoErrors();
    $this->post("$taskUrl/terbitkan")->assertRedirect()->assertSessionHasNoErrors();
    $this->patch($taskUrl, [...$fields, 'title' => 'Ubah setelah terbit'])->assertSessionHasErrors('task');
    $this->actingAs($student)->get('/praktik/tugas')->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.title', 'Catat pengiriman'));
});
