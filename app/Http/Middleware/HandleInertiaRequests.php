<?php

namespace App\Http\Middleware;

use App\Models\ClassroomTask;
use App\Services\TaskPracticeService;
use Closure;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Symfony\Component\HttpFoundation\Response;

class HandleInertiaRequests extends Middleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = parent::handle($request, $next);
        if ($request->isMethod('GET') && $this->practiceTaskScope($request) !== null && $request->user() !== null) {
            $response->headers->set('Cache-Control', 'private, no-store');
        }

        return $response;
    }

    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user()?->loadMissing('classroom:id,name,academic_year,code'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'moduleTasks' => function () use ($request): ?array {
                $scope = $this->practiceTaskScope($request);
                $student = $request->user();
                if ($scope === null || $student === null || $student->isAdmin() || $student->classroom_id === null) {
                    return null;
                }

                $module = $scope === 'home' ? null : $scope;
                $tasks = app(TaskPracticeService::class)->tasksFor($student, $module)
                    ->with(['submissions' => fn ($query) => $query->where('student_id', $student->id)
                        ->select(['id', 'classroom_task_id', 'status', 'submitted_at'])])
                    ->limit(5)->get()->makeHidden(['instructions', 'classroom_id', 'created_at', 'updated_at']);

                return ['module' => $module, 'tasks' => $tasks];
            },
            'flash' => [
                'toast' => $request->session()->get('toast'),
                'resetProgress' => $request->session()->get('resetProgress', false),
            ],
        ];
    }

    private function practiceTaskScope(Request $request): ?string
    {
        $route = $request->route()?->getName();
        if ($route === null || ! str_starts_with($route, 'practice.')) {
            return null;
        }

        [, $module, $action] = array_pad(explode('.', $route), 3, null);
        if ($module === 'home') {
            return 'home';
        }

        return in_array($module, ClassroomTask::MODULES, true) && in_array($action, ['index', 'show', 'create', 'edit', 'receipts', 'brochure'], true)
            ? $module
            : null;
    }
}
