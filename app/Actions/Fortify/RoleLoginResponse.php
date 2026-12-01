<?php

namespace App\Actions\Fortify;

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
        if ($user->isSuperadmin()) {
            $request->session()->forget('url.intended');
        }

        return redirect()->intended(route($user->dashboardRoute(), absolute: false));
    }
}
