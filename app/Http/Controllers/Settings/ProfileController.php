<?php

namespace App\Http\Controllers\Settings;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Services\ResetStudentProgressService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user->isSuperadmin(), 403);

        if ($user->isAdmin() && $user->teachingClassrooms()->exists()) {
            return back()->withErrors(['password' => 'Akun guru yang masih mengelola kelas tidak dapat dihapus.']);
        }

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    /**
     * Reset the authenticated student's practice progress.
     */
    public function resetProgress(
        ProfileDeleteRequest $request,
        ResetStudentProgressService $resetStudentProgressService,
    ): RedirectResponse {
        abort_unless($request->user()->role === UserRole::Student, 403);

        $resetStudentProgressService->reset($request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Progres praktik dan tugas berhasil direset.']);

        return to_route('profile.edit')->with('resetProgress', true);
    }
}
