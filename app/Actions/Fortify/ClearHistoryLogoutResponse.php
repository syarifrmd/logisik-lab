<?php

namespace App\Actions\Fortify;

use Inertia\Inertia;
use Laravel\Fortify\Http\Responses\LogoutResponse;
use Symfony\Component\HttpFoundation\Response;

class ClearHistoryLogoutResponse extends LogoutResponse
{
    public function toResponse(mixed $request): Response
    {
        Inertia::clearHistory();

        return parent::toResponse($request);
    }
}
