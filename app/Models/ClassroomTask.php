<?php

namespace App\Models;

use Database\Factories\ClassroomTaskFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $classroom_id
 * @property string $module
 * @property int|null $required_activity_count
 * @property Carbon|null $due_date
 * @property Carbon|null $published_at
 */
#[Fillable(['title', 'instructions', 'module', 'due_date', 'published_at', 'required_activity_count'])]
class ClassroomTask extends Model
{
    /** @use HasFactory<ClassroomTaskFactory> */
    use HasFactory;

    public const MODULES = ['products', 'inbound', 'outbound', 'shipments', 'barcode', 'catalog', 'reports'];

    protected $appends = ['activity_count'];

    protected $hidden = ['activity_count_products', 'activity_count_inbound', 'activity_count_outbound', 'activity_count_shipments'];

    /** @return Attribute<int, never> */
    protected function activityCount(): Attribute
    {
        return Attribute::get(fn (): int => (int) ($this->attributes['activity_count_'.$this->module] ?? 0));
    }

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
        return ['due_date' => 'date:Y-m-d', 'published_at' => 'datetime', 'required_activity_count' => 'integer'];
    }
}
