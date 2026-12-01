<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureCurrentTeacherSession
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $teacher = $request->user();
        $guard = Auth::guard('web');
        $missingAccount = $teacher === null && $request->session()->has($guard->getName());
        $revokedTeacher = $teacher?->isAdmin() && (
            $teacher->suspended_at !== null
            || $teacher->teacher_access_version !== $request->session()->get('teacher_access_version', 0)
        );

        if ($missingAccount || $revokedTeacher) {
            $guard->logoutCurrentDevice();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            Inertia::clearHistory();

            return $request->expectsJson()
                ? response()->json(['message' => __('Unauthenticated.')], 401)
                : to_route('login', status: 303);
        }

        $isStaff = $teacher !== null && $teacher->role !== UserRole::Student;
        Inertia::encryptHistory($isStaff);
        $response = $next($request);
        if ($isStaff && $request->isMethod('GET')) {
            $response->headers->set('Cache-Control', 'private, no-store');
        }

        return $response;
    }
}
