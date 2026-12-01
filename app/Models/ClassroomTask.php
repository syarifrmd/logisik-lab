<?php

namespace App\Models;

use Database\Factories\ClassroomTaskFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $classroom_id
 * @property Carbon|null $due_date
 * @property Carbon|null $published_at
 */
#[Fillable(['title', 'instructions', 'module', 'due_date', 'published_at'])]
class ClassroomTask extends Model
{
    /** @use HasFactory<ClassroomTaskFactory> */
    use HasFactory;

    public const MODULES = ['products', 'inbound', 'outbound', 'shipments', 'barcode', 'catalog', 'reports'];

    /** @return BelongsTo<Classroom, $this> */
    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    /** @return HasMany<TaskSubmission, $this> */
    public function submissions(): HasMany
    {
        return $this->hasMany(TaskSubmission::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['due_date' => 'date:Y-m-d', 'published_at' => 'datetime'];
    }
}
