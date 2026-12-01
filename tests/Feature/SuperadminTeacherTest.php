<?php

use App\Enums\UserRole;
use App\Models\Classroom;
use App\Models\User;
use Database\Seeders\TeacherSeeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

test('teachers and students cannot access account management', function (): void {
    $index = route('superadmin.teachers.index');
    $this->get($index)->assertRedirect(route('login'));
    $this->actingAs(User::factory()->admin()->create())->get($index)->assertForbidden();
    $this->actingAs(User::factory()->create())->post(route('superadmin.teachers.store'), [])->assertForbidden();
});

test('teachers redirected to login from the superadmin area land in their own portal', function (): void {
    $teacher = User::factory()->admin()->create();
    $this->get(route('superadmin.teachers.index'))->assertRedirect(route('login'));
    $this->post(route('login.store'), ['email' => $teacher->email, 'password' => 'password'])
        ->assertRedirect(route('admin.dashboard', absolute: false));
});

test('superadmins use the shared login and only see teacher accounts', function (): void {
    $superadmin = User::factory()->superadmin()->create();
    $teacher = User::factory()->admin()->create(['name' => 'Guru Praktik']);
    User::factory()->create();
    Classroom::factory()->for($teacher, 'teacher')->create();

    $this->withSession(['url.intended' => route('admin.dashboard')])->post(route('login.store'), [
        'email' => $superadmin->email,
        'password' => 'password',
    ])->assertRedirect(route('superadmin.teachers.index', absolute: false));
    $this->get(route('superadmin.teachers.index', ['search' => 'Praktik']))
        ->assertOk()->assertViewHas('page', fn (array $page): bool => $page['encryptHistory'] === true)
        ->assertInertia(fn (Assert $page) => $page
            ->component('superadmin/teachers')
            ->has('teachers.data', 1)
            ->where('teachers.data.0.id', $teacher->id)
            ->where('teachers.data.0.teaching_classrooms_count', 1)
            ->where('teachers.data.0.suspended_at', null)
            ->missing('teachers.data.0.password'));
    $this->get(route('admin.dashboard'))->assertForbidden();
    $this->get(route('superadmin.teachers.index', ['search' => ['invalid'], 'status' => ['invalid']]))->assertOk();
    $this->get(route('practice.home'))->assertRedirect(route('superadmin.teachers.index'));
    $this->delete(route('profile.reset-progress'), ['password' => 'password'])->assertForbidden();
    $this->post(route('logout'))->assertSessionHas('inertia.clear_history', true);
});

test('superadmins create and edit teacher accounts without changing account roles', function (): void {
    $operator = User::factory()->superadmin()->create();
    $student = User::factory()->create();
    $password = 'LatihanGuru2026!';
    $fields = [
        'name' => 'Guru Gudang',
        'email' => 'GURU.BARU@example.test',
        'password' => $password,
        'password_confirmation' => $password,
        'role' => 'superadmin',
        'classroom_id' => 99,
    ];

    $this->actingAs($operator)->post(route('superadmin.teachers.store'), $fields)->assertRedirect(route('superadmin.teachers.index'));
    $teacher = User::where('email', 'guru.baru@example.test')->sole();
    expect($teacher->role)->toBe(UserRole::Admin)->and($teacher->classroom_id)->toBeNull();
    $classroom = Classroom::factory()->for($teacher, 'teacher')->create();
    $this->post(route('superadmin.teachers.store'), $fields)->assertSessionHasErrors('email');
    $this->patch(route('superadmin.teachers.update', $student), $fields)->assertNotFound();
    $this->patch(route('superadmin.teachers.access', $operator), ['suspended' => true])->assertNotFound();

    $this->patch(route('superadmin.teachers.update', $teacher), ['name' => 'Guru Pergudangan', 'email' => 'guru.baru@example.test'])
        ->assertRedirect()->assertSessionHasNoErrors();
    expect($classroom->fresh()->teacher_id)->toBe($teacher->id);
    $this->post(route('logout'))->assertRedirect();
    $this->post(route('login.store'), ['email' => $teacher->email, 'password' => $password])->assertRedirect(route('admin.dashboard', absolute: false));
    $this->assertAuthenticatedAs($teacher);
});

test('suspending a teacher prevents login and invalidates earlier sessions after reactivation', function (): void {
    $operator = User::factory()->superadmin()->create();
    $teacher = User::factory()->admin()->create();
    $classroom = Classroom::factory()->for($teacher, 'teacher')->create();
    $student = User::factory()->for($classroom)->create();
    $accessUrl = route('superadmin.teachers.access', $teacher);

    $this->actingAs($operator)->patch($accessUrl, ['suspended' => true])->assertRedirect();
    $this->get(route('superadmin.teachers.index', ['status' => 'suspended']))->assertInertia(fn (Assert $page) => $page
        ->has('teachers.data', 1)
        ->where('teachers.data.0.id', $teacher->id)
        ->has('teachers.data.0.suspended_at'));
    $this->post(route('logout'))->assertRedirect();
    $this->post(route('login.store'), ['email' => $teacher->email, 'password' => 'password'])->assertSessionHasErrors('email');
    $this->assertGuest();
    $this->actingAs($student)->get(route('practice.home'))->assertOk();

    $this->actingAs($operator)->patch($accessUrl, ['suspended' => false])->assertRedirect();
    $this->actingAs($teacher->fresh())->withSession(['teacher_access_version' => 0])->get(route('profile.edit'))->assertRedirect(route('login'));
    $this->assertGuest();

    $this->post(route('login.store'), ['email' => $teacher->email, 'password' => 'password'])->assertRedirect(route('admin.dashboard', absolute: false));
    $this->get(route('admin.classrooms.show', $classroom))->assertOk();
});

test('changing a teacher password invalidates active sessions and old credentials', function (): void {
    $operator = User::factory()->superadmin()->create();
    $teacher = User::factory()->admin()->create();
    $oldResetToken = Password::createToken($teacher);

    $this->actingAs($operator)->patch(route('superadmin.teachers.update', $teacher), [
        'name' => $teacher->name,
        'email' => $teacher->email,
        'password' => 'PassBaruGuru2026!',
        'password_confirmation' => 'PassBaruGuru2026!',
    ])->assertRedirect()->assertSessionHasNoErrors();
    expect(Password::tokenExists($teacher, $oldResetToken))->toBeFalse();
    $this->actingAs($teacher->fresh())->withSession(['teacher_access_version' => 0])
        ->patch(route('profile.update'), [], ['X-Inertia' => 'true'])
        ->assertStatus(303)->assertRedirect(route('login'));
    $this->post(route('login.store'), ['email' => $teacher->email, 'password' => 'password'])->assertSessionHasErrors('email');
    $this->post(route('login.store'), ['email' => $teacher->email, 'password' => 'PassBaruGuru2026!'])->assertRedirect(route('admin.dashboard', absolute: false));
});

test('the console creates a unique superadmin and does not convert existing accounts', function (): void {
    $teacher = User::factory()->admin()->create();
    $this->artisan('app:make-superadmin', ['email' => $teacher->email])->assertFailed();
    $this->artisan('app:make-superadmin', ['email' => 'guru@gmail.com', '--generate-password' => true])->assertSuccessful();
    $superadmin = User::where('email', 'guru@gmail.com')->sole();
    $this->artisan('app:make-teacher', ['email' => $superadmin->email])->assertFailed();
    $this->seed(TeacherSeeder::class);

    expect($teacher->fresh()->role)->toBe(UserRole::Admin)
        ->and($superadmin->fresh()->role)->toBe(UserRole::Superadmin)
        ->and($superadmin->fresh()->password)->toBe($superadmin->password);
});

test('separately issued browser sessions and remember cookies are revoked for a suspended teacher', function (): void {
    $operator = User::factory()->superadmin()->create();
    $teacher = User::factory()->admin()->create();
    $sessionKey = config('session.cookie');
    $rememberKey = Auth::guard('web')->getRecallerName();
    $credentials = ['email' => $teacher->email, 'password' => 'password'];
    $login = $this->post(route('login.store'), [...$credentials, 'remember' => true])->assertRedirect();
    $firstSession = $login->getCookie($sessionKey)->getValue();
    $rememberedSession = $login->getCookie($rememberKey)->getValue();

    Auth::forgetGuards();
    $secondSession = $this->withCookie($sessionKey, Str::random(40))
        ->post(route('login.store'), $credentials)->assertRedirect()->getCookie($sessionKey)->getValue();
    expect($firstSession)->not->toBe($secondSession);

    $accessUrl = route('superadmin.teachers.access', $teacher);
    $this->withCookie($sessionKey, Str::random(40))->actingAs($operator)->patch($accessUrl, ['suspended' => true])->assertRedirect();
    Auth::forgetGuards();
    $this->withCookie($sessionKey, $firstSession)->get(route('admin.dashboard'))
        ->assertStatus(303)->assertRedirect(route('login'))->assertSessionHas('inertia.clear_history', true);

    $this->withCookie($sessionKey, Str::random(40))->actingAs($operator)->patch($accessUrl, ['suspended' => false])->assertRedirect();
    Auth::forgetGuards();
    $this->withCookie($sessionKey, $secondSession)->get(route('admin.dashboard'))->assertStatus(303)->assertRedirect(route('login'));

    Auth::forgetGuards();
    $this->withCookie($sessionKey, Str::random(40))->withCookie($rememberKey, $rememberedSession)
        ->get(route('admin.dashboard'))->assertRedirect(route('login'));
    $this->assertGuest();
});
