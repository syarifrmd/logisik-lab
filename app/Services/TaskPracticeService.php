<?php

namespace App\Services;

use App\Enums\TransactionType;
use App\Models\ClassroomTask;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as Query;
use Illuminate\Support\Facades\DB;

class TaskPracticeService
{
    public const AUTOMATIC_MODULES = ['products', 'inbound', 'outbound', 'shipments'];

    /** @return Builder<ClassroomTask> */
    public function tasksFor(User $student, ?string $module = null): Builder
    {
        $tasks = ClassroomTask::query()
            ->select('classroom_tasks.*')
            ->where('classroom_id', $student->classroom_id)
            ->whereNotNull('published_at')
            ->when($module, fn (Builder $query) => $query->where('module', $module))
            ->with(['submissions' => fn ($query) => $query->where('student_id', $student->id)])
            ->latest('published_at')->orderByDesc('id');

        $workspaceId = $student->workspace?->id;
        if ($workspaceId === null) {
            return $tasks;
        }

        foreach (self::AUTOMATIC_MODULES as $automaticModule) {
            $query = $this->activity($automaticModule, $workspaceId)
                ->where('classroom_tasks.module', $automaticModule)
                ->whereNotNull('classroom_tasks.required_activity_count')
                ->whereColumn('created_at', '>', 'classroom_tasks.published_at')
                ->selectRaw('count(*)');
            $tasks->selectSub($query, 'activity_count_'.$automaticModule);
        }

        return $tasks;
    }

    public function countFor(ClassroomTask $task, User $student): int
    {
        $workspaceId = $student->workspace?->id;
        if ($workspaceId === null || $task->published_at === null || ! in_array($task->module, self::AUTOMATIC_MODULES, true)) {
            return 0;
        }

        return $this->activity($task->module, $workspaceId)->where('created_at', '>', $task->published_at)->count();
    }

    private function activity(string $module, int $workspaceId): Query
    {
        $query = match ($module) {
            'products' => DB::table('products')->whereNull('archived_at'),
            'inbound', 'outbound' => DB::table('stock_transactions')
                ->where('type', $module === 'inbound' ? TransactionType::Inbound->value : TransactionType::Outbound->value)
                ->whereNull('voided_at'),
            'shipments' => DB::table('shipments')->where('status', '!=', 'cancelled'),
            default => throw new \InvalidArgumentException("Unsupported automatic practice module: {$module}"),
        };

        return $query->where('workspace_id', $workspaceId);
    }
}
