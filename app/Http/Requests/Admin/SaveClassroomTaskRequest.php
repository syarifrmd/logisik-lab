<?php

namespace App\Http\Requests\Admin;

use App\Models\Classroom;
use App\Models\ClassroomTask;
use App\Services\TaskPracticeService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveClassroomTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        $classroom = $this->route('classroom');
        abort_unless($classroom instanceof Classroom && $classroom->teacher_id === $this->user()?->id, 404);

        return true;
    }

    /** @return array<string, array<mixed>> */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:120'],
            'instructions' => ['required', 'string', 'max:4000'],
            'module' => ['required', Rule::in(ClassroomTask::MODULES)],
            'publish' => ['sometimes', 'boolean'],
            'due_date' => ['nullable', 'date_format:Y-m-d', Rule::when($this->isMethod('POST') && $this->boolean('publish'), ['after_or_equal:today'])],
            'required_activity_count' => [
                Rule::prohibitedIf(! in_array($this->input('module'), TaskPracticeService::AUTOMATIC_MODULES, true)),
                'nullable', 'integer', 'min:1', 'max:100',
            ],
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return ['title' => 'judul', 'instructions' => 'instruksi', 'module' => 'modul', 'due_date' => 'tenggat', 'required_activity_count' => 'target aktivitas'];
    }
}
