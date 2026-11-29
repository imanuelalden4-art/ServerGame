<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Administrator;
use App\Models\User;
use App\Support\Validate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function signup(Request $request)
    {
        $data = $request->only(['username', 'password']);

        $violations = Validate::check($data, [
            'username' => ['required' => true, 'min' => 4, 'max' => 60],
            'password' => ['required' => true, 'min' => 5, 'max' => 20],
        ]);
        if ($violations) {
            return Validate::fail($violations);
        }

        if (User::where('username', $data['username'])->exists()
            || Administrator::where('username', $data['username'])->exists()) {
            return response()->json(['status' => 'invalid', 'message' => 'Username already exists'], 400);
        }

        $user = User::create([
            'username' => $data['username'],
            'password' => $data['password'], // di-hash otomatis oleh cast
        ]);

        return response()->json([
            'status' => 'success',
            'token' => $user->createToken('auth')->plainTextToken,
        ], 201);
    }

    public function signin(Request $request)
    {
        $data = $request->only(['username', 'password']);

        $violations = Validate::check($data, [
            'username' => ['required' => true],
            'password' => ['required' => true],
        ]);
        if ($violations) {
            return Validate::fail($violations);
        }

        $role = 'admin';
        $account = Administrator::where('username', $data['username'])->first();

        if (!$account || !Hash::check($data['password'], $account->password)) {
            $role = 'user';
            $account = User::where('username', $data['username'])->first();
        }

        if (!$account || !Hash::check($data['password'], $account->password)) {
            return response()->json([
                'status' => 'invalid',
                'message' => 'Wrong username or password',
            ], 401);
        }

        if ($role === 'user' && $account->deleted_at !== null) {
            return response()->json([
                'status' => 'blocked',
                'message' => 'User blocked',
                'reason' => $account->delete_reason ?? 'You have been blocked by an administrator',
            ], 403);
        }

        $account->last_login_at = now();
        $account->save();

        return response()->json([
            'status' => 'success',
            'token' => $account->createToken('auth')->plainTextToken,
            'role' => $role,
        ], 200);
    }

    public function signout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['status' => 'success'], 200);
    }
}