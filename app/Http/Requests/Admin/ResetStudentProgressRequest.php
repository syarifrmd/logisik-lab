<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Models\User;

class ResetStudentProgressRequest extends ProfileDeleteRequest
{
    public function authorize(): bool
    {
        $student = $this->route('student');
        abort_unless($student instanceof User && $student->role === UserRole::Student && $student->classroom?->teacher_id === $this->user()?->id, 404);

        return true;
    }
}
