<?php

namespace App\Models;

use Database\Factories\TaskSubmissionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $student_id
 * @property string $status
 * @property int $attempt
 * @property Carbon $submitted_at
 */
#[Fillable(['student_id', 'note', 'status', 'feedback', 'attempt', 'submitted_at'])]
class TaskSubmission extends Model
{
    /** @use HasFactory<TaskSubmissionFactory> */
    use HasFactory;

    /** @return BelongsTo<ClassroomTask, $this> */
    public function classroomTask(): BelongsTo
    {
        return $this->belongsTo(ClassroomTask::class);
    }

    /** @return BelongsTo<User, $this> */
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['submitted_at' => 'datetime', 'attempt' => 'integer'];
    }
}
