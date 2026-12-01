<?php

namespace App\Http\Requests\Superadmin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class SaveTeacherRequest extends FormRequest
{
    public function authorize(): bool
    {
        $teacher = $this->route('teacher');
        abort_unless($teacher === null || ($teacher instanceof User && $teacher->isAdmin()), 404);

        return $this->user()?->isSuperadmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $email = $this->input('email');
        if (is_string($email)) {
            $this->merge(['email' => Str::lower(trim($email))]);
        }
    }

    /** @return array<string, array<mixed>> */
    public function rules(): array
    {
        $email = Rule::unique('users', 'email');
        $teacher = $this->route('teacher');
        if ($teacher instanceof User) {
            $email->ignore($teacher);
        }

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', $email],
            'password' => [$this->isMethod('POST') ? 'required' : 'nullable', 'string', Password::default(), 'confirmed'],
        ];
    }
}
