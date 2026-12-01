<?php

namespace App\Http\Requests\Practice;

use App\Models\Shipment;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ShipmentContactsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $shipment = $this->route('shipment');

        abort_if($shipment instanceof Shipment && $shipment->workspace_id !== $this->user()?->workspace?->id, 404);

        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'sender_name' => ['nullable', 'string', 'max:150'],
            'sender_address' => ['nullable', 'string', 'max:500'],
            'sender_phone' => ['nullable', 'string', 'max:32'],
            'recipient_name' => ['nullable', 'string', 'max:150'],
            'recipient_address' => ['nullable', 'string', 'max:500'],
            'recipient_phone' => ['nullable', 'string', 'max:32'],
        ];
    }
}
