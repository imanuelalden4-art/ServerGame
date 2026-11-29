<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\GameController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // Publik (tanpa token)
    Route::post('auth/signup', [AuthController::class, 'signup']);
    Route::post('auth/signin', [AuthController::class, 'signin']);

    Route::get('games', [GameController::class, 'index']);
    Route::get('games/{slug}', [GameController::class, 'show']);
    Route::get('games/{slug}/scores', [GameController::class, 'scores']);

   
    Route::middleware('api.auth')->group(function () {

        Route::post('auth/signout', [AuthController::class, 'signout']);

      
        Route::post('games', [GameController::class, 'store']);
        Route::put('games/{slug}', [GameController::class, 'update']);
        Route::delete('games/{slug}', [GameController::class, 'destroy']);
        Route::post('games/{slug}/upload', [GameController::class, 'upload']);
        Route::post('games/{slug}/scores', [GameController::class, 'postScore']);

    
        Route::get('users/{username}', [UserController::class, 'show'])
            ->where('username', '[A-Za-z0-9_\-\.]+');

    
        Route::middleware('admin')->group(function () {
            Route::get('admins', [UserController::class, 'admins']);
            Route::get('users', [UserController::class, 'index']);
            Route::post('users', [UserController::class, 'store']);
            Route::put('users/{id}', [UserController::class, 'update'])->whereNumber('id');
            Route::delete('users/{id}', [UserController::class, 'destroy'])->whereNumber('id');
            Route::put('users/{id}/block', [UserController::class, 'block'])->whereNumber('id');
            Route::put('users/{id}/unblock', [UserController::class, 'unblock'])->whereNumber('id');
        });
    });
});