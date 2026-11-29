<?php

namespace App\Http\Middleware;

use App\Models\Administrator;
use Closure;
use Illuminate\Http\Request;

class AdminOnly
{
    public function handle(Request $request, Closure $next)
    {
        if (!($request->user() instanceof Administrator)) {
            return response()->json([
                'status' => 'forbidden',
                'message' => 'You are not the administrator',
            ], 403);
        }

        return $next($request);
    }
}