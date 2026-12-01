<?php

namespace App\Actions\Fortify;

use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\LoginResponse;
use Symfony\Component\HttpFoundation\Response;

class RoleLoginResponse implements LoginResponse
{
    public function toResponse(mixed $request): Response
    {
        if ($request->wantsJson()) {
            return response()->json(['two_factor' => false]);
        }

        $user = $request->user();
        $intended = $request->session()->get('url.intended');
        $intendedPath = is_string($intended) ? parse_url($intended, PHP_URL_PATH) : null;
        $teachersPath = route('superadmin.teachers.index', absolute: false);
        if ($user->isSuperadmin() || (is_string($intendedPath) && Str::is([$teachersPath, $teachersPath.'/*'], rtrim($intendedPath, '/')))) {
            $request->session()->forget('url.intended');
        }

        return redirect()->intended(route($user->dashboardRoute(), absolute: false));
    }
}
