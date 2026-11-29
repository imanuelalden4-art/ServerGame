<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

class ApiAuth
{
    public function handle(Request $request, Closure $next)
    {
        // Upload game mengirim token lewat form parameter `token`
        $plain = $request->bearerToken() ?: $request->input('token');

        if (!$plain) {
            return response()->json(['status' => 'unauthenticated', 'message' => 'Missing token'], 401);
        }

        $token = PersonalAccessToken::findToken($plain);
        $account = $token?->tokenable;

        if (!$token || !$account) {
            return response()->json(['status' => 'unauthenticated', 'message' => 'Invalid token'], 401);
        }

        if ($account instanceof User && $account->deleted_at !== null) {
            return response()->json([
                'status' => 'blocked',
                'message' => 'User blocked',
                'reason' => $account->delete_reason ?? 'You have been blocked by an administrator',
            ], 403);
        }

        $account->withAccessToken($token);
        $request->setUserResolver(fn () => $account);

        return $next($request);
    }
}