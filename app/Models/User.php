<?php

namespace App\Models;

use App\Enums\UserRole;
use Carbon\CarbonImmutable;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property UserRole $role
 * @property int|null $classroom_id
 * @property-read Classroom|null $classroom
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property CarbonImmutable|null $suspended_at
 * @property int $teacher_access_version
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read PracticeWorkspace|null $workspace
 */
#[Fillable(['name', 'email', 'password', 'classroom_id'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'suspended_at', 'teacher_access_version'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected $attributes = ['role' => 'student', 'teacher_access_version' => 0];

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    public function isSuperadmin(): bool
    {
        return $this->role === UserRole::Superadmin;
    }

    public function dashboardRoute(): string
    {
        return match ($this->role) {
            UserRole::Superadmin => 'superadmin.teachers.index',
            UserRole::Admin => 'admin.dashboard',
            UserRole::Student => 'practice.home',
        };
    }

    public function revokeTeacherAccess(): void
    {
        $this->teacher_access_version++;
        $this->remember_token = null;
    }

    /** @return BelongsTo<Classroom, $this> */
    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    /** @return HasMany<Classroom, $this> */
    public function teachingClassrooms(): HasMany
    {
        return $this->hasMany(Classroom::class, 'teacher_id');
    }

    /** @return HasMany<TaskSubmission, $this> */
    public function taskSubmissions(): HasMany
    {
        return $this->hasMany(TaskSubmission::class, 'student_id');
    }

    /**
     * Get the practice workspace for this user.
     *
     * @return HasOne<PracticeWorkspace, $this>
     */
    public function workspace(): HasOne
    {
        return $this->hasOne(PracticeWorkspace::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'suspended_at' => 'immutable_datetime',
            'teacher_access_version' => 'integer',
        ];
    }
}
