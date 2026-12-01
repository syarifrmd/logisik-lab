<?php

namespace App\Http\Controllers\Superadmin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Superadmin\SaveTeacherRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    public function index(Request $request): Response
    {
        $searchInput = $request->query('search');
        $search = is_string($searchInput) ? mb_substr(trim($searchInput), 0, 255) : '';
        $status = match ($request->query('status')) {
            'active' => 'active',
            'suspended' => 'suspended',
            default => '',
        };

        return Inertia::render('superadmin/teachers', [
            'teachers' => User::where('role', UserRole::Admin)
                ->select(['id', 'name', 'email', 'suspended_at'])
                ->withCount('teachingClassrooms')
                ->when($search !== '', fn ($query) => $query->where(fn ($teacher) => $teacher
                    ->whereLike('name', '%'.$search.'%')->orWhereLike('email', '%'.$search.'%')))
                ->when($status === 'active', fn ($query) => $query->whereNull('suspended_at'))
                ->when($status === 'suspended', fn ($query) => $query->whereNotNull('suspended_at'))
                ->orderBy('name')->orderBy('id')->paginate(15)->withQueryString()
                ->through(fn (User $teacher) => $teacher->makeVisible('suspended_at')),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function store(SaveTeacherRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request): void {
            $teacher = new User($request->validated());
            $teacher->role = UserRole::Admin;
            $teacher->save();
            Password::broker()->deleteToken($teacher);
        });

        return to_route('superadmin.teachers.index')
            ->with('toast', ['type' => 'success', 'message' => 'Akun guru berhasil dibuat.']);
    }

    public function update(SaveTeacherRequest $request, User $teacher): RedirectResponse
    {
        DB::transaction(function () use ($request, $teacher): void {
            $teacher = User::where('role', UserRole::Admin)->lockForUpdate()->findOrFail($teacher->id);
            $emailChanged = $teacher->email !== $request->validated('email');
            $passwordChanged = $request->filled('password');
            if ($emailChanged || $passwordChanged) {
                Password::broker()->deleteToken($teacher);
                $teacher->revokeTeacherAccess();
            }

            $teacher->fill($request->safe()->only(['name', 'email']));
            if ($emailChanged) {
                $teacher->email_verified_at = null;
            }
            if ($passwordChanged) {
                $teacher->password = $request->string('password')->toString();
            }
            $teacher->save();

            if ($emailChanged) {
                Password::broker()->deleteToken($teacher);
            }
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => 'Akun guru berhasil diperbarui.']);
    }

    public function access(Request $request, User $teacher): RedirectResponse
    {
        abort_unless($teacher->isAdmin(), 404);
        $request->validate(['suspended' => ['required', 'boolean']]);
        $suspended = $request->boolean('suspended');

        DB::transaction(function () use ($teacher, $suspended): void {
            $teacher = User::where('role', UserRole::Admin)->lockForUpdate()->findOrFail($teacher->id);
            if ($suspended === ($teacher->suspended_at !== null)) {
                return;
            }

            if ($suspended) {
                $teacher->revokeTeacherAccess();
                Password::broker()->deleteToken($teacher);
            }
            $teacher->suspended_at = $suspended ? now() : null;
            $teacher->save();
        }, 3);

        return back()->with('toast', ['type' => 'success', 'message' => $suspended ? 'Akun guru dinonaktifkan.' : 'Akun guru diaktifkan kembali.']);
    }
}
