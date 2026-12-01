<?php

use App\Enums\TransactionType;
use App\Models\Classroom;
use App\Models\ClassroomTask;
use App\Models\PracticeWorkspace;
use App\Models\Product;
use App\Models\StockTransaction;
use App\Models\TaskSubmission;
use App\Models\User;
use Database\Seeders\ClassroomTaskSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

test('teacher reset requires ownership and a password and clears only the selected student progress', function (): void {
    $classroom = Classroom::factory()->create();
    $task = ClassroomTask::factory()->for($classroom)->published()->create();
    $student = User::factory()->for($classroom)->create();
    $classmate = User::factory()->for($classroom)->create();
    TaskSubmission::factory()->for($task)->for($student, 'student')->create();
    TaskSubmission::factory()->for($task)->for($classmate, 'student')->create();
    PracticeWorkspace::factory()->for($student)->create();
    $route = route('admin.students.reset-progress', $student);

    $this->actingAs(User::factory()->admin()->create())->delete($route, ['password' => 'password'])->assertNotFound();
    $this->actingAs($classroom->teacher)->delete($route, ['password' => 'wrong-password'])->assertSessionHasErrors('password');
    $this->delete($route, ['password' => 'password'])->assertRedirect(route('admin.students.show', $student));
    $this->get(route('admin.students.show', $student))->assertInertia(fn (Assert $page) => $page
        ->where('student.id', $student->id)
        ->where('classroom.id', $classroom->id)
        ->where('classroomTasks.data.0.submissions', []));
    $this->get(route('admin.students.show', $classmate))->assertInertia(fn (Assert $page) => $page->has('classroomTasks.data.0.submissions', 1));
    expect($student->workspace()->exists())->toBeFalse();
});

test('student profile reset clears submissions even without a workspace and retains published tasks', function (): void {
    $task = ClassroomTask::factory()->published()->create();
    $student = User::factory()->for($task->classroom)->create();
    TaskSubmission::factory()->for($task)->for($student, 'student')->create(['status' => 'approved']);

    $this->actingAs($student)->delete(route('profile.reset-progress'), ['password' => 'password'])->assertRedirect(route('profile.edit'));
    $this->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page
        ->where('tasks.data.0.id', $task->id)
        ->where('tasks.data.0.submissions', []));
});

test('a teacher publishes immediately and activity in the assigned module unlocks automatic approval', function (): void {
    $this->travelTo(now()->startOfSecond());

    $classroom = Classroom::factory()->create();
    $student = User::factory()->for($classroom)->create();
    $workspace = PracticeWorkspace::factory()->for($student)->create();
    Product::factory()->for($workspace, 'workspace')->create(['created_at' => now()->subMinute()]);

    $this->actingAs($classroom->teacher)->post(route('admin.classrooms.tasks.store', $classroom), [
        'title' => 'Tambah jenis barang',
        'module' => 'products',
        'instructions' => 'Catat satu barang baru.',
        'required_activity_count' => 1,
        'publish' => true,
    ])->assertRedirect()->assertSessionHasNoErrors();

    $task = $classroom->tasks()->firstOrFail();

    $this->actingAs($student)->get(route('practice.products.index'))->assertInertia(fn (Assert $page) => $page
        ->where('moduleTasks.tasks.0.id', $task->id)
        ->where('moduleTasks.tasks.0.activity_count', 0));
    $this->post(route('practice.tasks.submit', $task), ['attempt' => 0])->assertSessionHasErrors('submission');

    $this->travel(2)->seconds();
    Product::factory()->for($workspace, 'workspace')->create(['archived_at' => now()]);
    $this->get(route('practice.tasks.index'))->assertInertia(fn (Assert $page) => $page->where('tasks.data.0.activity_count', 0));
    Product::factory()->for($workspace, 'workspace')->create();

    $this->get(route('practice.products.index'))->assertInertia(fn (Assert $page) => $page->where('moduleTasks.tasks.0.activity_count', 1));
    $this->post(route('practice.tasks.submit', $task), ['attempt' => 0])->assertRedirect()->assertSessionHasNoErrors();
    $this->get(route('practice.products.index'))->assertInertia(fn (Assert $page) => $page->where('moduleTasks.tasks.0.submissions.0.status', 'approved'));

    $this->actingAs($classroom->teacher)->get(route('admin.students.show', $student))->assertInertia(fn (Assert $page) => $page
        ->where('collectedTasks', 1)
        ->where('classroomTasks.data.0.id', $task->id)
        ->where('classroomTasks.data.0.submissions.0.status', 'approved')
        ->where('classroomTasks.data.0.activity_count', 1));
});

test('inbound evidence excludes opening balances, wrong workspaces, and voided transactions', function (): void {
    $task = ClassroomTask::factory()->published()->create([
        'module' => 'inbound',
        'required_activity_count' => 2,
        'published_at' => now()->subMinute(),
    ]);
    $student = User::factory()->for($task->classroom)->create();
    $workspace = PracticeWorkspace::factory()->for($student)->create();
    $product = Product::factory()->for($workspace, 'workspace')->create();
    $foreignProduct = Product::factory()->create();
    StockTransaction::factory()->for($workspace, 'workspace')->for($product)->create(['type' => TransactionType::Opening->value]);
    StockTransaction::factory()->for($workspace, 'workspace')->for($product)->create(['voided_at' => now()]);
    StockTransaction::factory()->for($foreignProduct->workspace, 'workspace')->for($foreignProduct, 'product')->create();
    StockTransaction::factory()->for($workspace, 'workspace')->for($product)->create();

    $this->actingAs($student)->get(route('practice.inbound.index'))->assertInertia(fn (Assert $page) => $page
        ->where('moduleTasks.tasks.0.activity_count', 1));
    $this->get(route('practice.outbound.index'))->assertInertia(fn (Assert $page) => $page->has('moduleTasks.tasks', 0));
    $this->post(route('practice.tasks.submit', $task), ['attempt' => 0])->assertSessionHasErrors('submission');
});

test('unsupported modules cannot bypass teacher review by posting an automatic target', function (): void {
    $classroom = Classroom::factory()->create();
    $this->actingAs($classroom->teacher)->post(route('admin.classrooms.tasks.store', $classroom), [
        'title' => 'Tulis ringkasan laporan',
        'module' => 'reports',
        'instructions' => 'Tulis temuan dari laporan.',
        'required_activity_count' => 1,
        'publish' => true,
    ])->assertSessionHasErrors('required_activity_count');
});

test('example tasks are repeatable and only published for active classes', function (): void {
    $classroom = Classroom::factory()->create();
    $closedClassroom = Classroom::factory()->create(['is_active' => false]);

    $this->seed(ClassroomTaskSeeder::class);
    $this->seed(ClassroomTaskSeeder::class);

    $this->actingAs($classroom->teacher)->get(route('admin.classrooms.tasks.index', $classroom))
        ->assertInertia(fn (Assert $page) => $page->has('tasks.data', 5));
    $this->actingAs($closedClassroom->teacher)->get(route('admin.classrooms.tasks.index', $closedClassroom))
        ->assertInertia(fn (Assert $page) => $page->has('tasks.data', 0));
});
