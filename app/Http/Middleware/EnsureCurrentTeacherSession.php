<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureCurrentTeacherSession
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $teacher = $request->user();
        if (! $teacher?->isAdmin()) {
            return $next($request);
        }

        if ($teacher->suspended_at !== null || $teacher->teacher_access_version !== $request->session()->get('teacher_access_version', 0)) {
            Auth::guard('web')->logoutCurrentDevice();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return $request->expectsJson() ? response()->json(['message' => __('Unauthenticated.')], 401) : to_route('login');
        }

        $response = $next($request);
        if ($request->isMethod('GET')) {
            $response->headers->set('Cache-Control', 'private, no-store');
        }

        return $response;
    }
}
