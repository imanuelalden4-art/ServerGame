<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Administrator;
use App\Models\Game;
use App\Models\Score;
use App\Models\User;
use App\Support\Validate;
use Illuminate\Http\Request;

class UserController extends Controller
{
    private function usernameTaken(string $username, ?int $ignoreUserId = null): bool
    {
        $q = User::where('username', $username);
        if ($ignoreUserId) {
            $q->where('id', '!=', $ignoreUserId);
        }
        return $q->exists() || Administrator::where('username', $username)->exists();
    }

    private function rules(): array
    {
        return [
            'username' => ['required' => true, 'min' => 4, 'max' => 60],
            'password' => ['required' => true, 'min' => 5, 'max' => 20],
        ];
    }

    public function admins()
    {
        $admins = Administrator::orderBy('id')->get();

        return response()->json([
            'totalElements' => $admins->count(),
            'content' => $admins->map(fn ($a) => [
                'username' => $a->username,
                'last_login_at' => $a->last_login_at,
                'created_at' => $a->created_at,
                'updated_at' => $a->updated_at,
            ]),
        ]);
    }

    public function index()
    {
        $users = User::orderBy('id')->get();

        return response()->json([
            'totalElements' => $users->count(),
            'content' => $users->map(fn ($u) => [
                'id' => $u->id,
                'username' => $u->username,
                'last_login_at' => $u->last_login_at,
                'created_at' => $u->created_at,
                'updated_at' => $u->updated_at,
                'blocked' => $u->deleted_at !== null,
                'delete_reason' => $u->delete_reason,
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->only(['username', 'password']);
        $violations = Validate::check($data, $this->rules());
        if ($violations) {
            return Validate::fail($violations);
        }

        if ($this->usernameTaken($data['username'])) {
            return response()->json(['status' => 'invalid', 'message' => 'Username already exists'], 400);
        }

        $user = User::create($data);

        return response()->json(['status' => 'success', 'username' => $user->username], 201);
    }

    public function update(Request $request, $id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['status' => 'not-found', 'message' => 'User Not found'], 404);
        }

        $data = $request->only(['username', 'password']);
        $violations = Validate::check($data, $this->rules());
        if ($violations) {
            return Validate::fail($violations);
        }

        if ($this->usernameTaken($data['username'], $user->id)) {
            return response()->json(['status' => 'invalid', 'message' => 'Username already exists'], 400);
        }

        $user->update($data);

        return response()->json(['status' => 'success', 'username' => $user->username], 201);
    }

    public function destroy($id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['status' => 'not-found', 'message' => 'User Not found'], 404);
        }

        $user->delete();

        return response()->noContent();
    }

   
    public function block(Request $request, $id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['status' => 'not-found', 'message' => 'User Not found'], 404);
        }

        $user->deleted_at = now();
        $user->delete_reason = $request->input('reason', 'You have been blocked by an administrator');
        $user->save();

        return response()->json(['status' => 'success']);
    }

    public function unblock($id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['status' => 'not-found', 'message' => 'User Not found'], 404);
        }

        $user->deleted_at = null;
        $user->delete_reason = null;
        $user->save();

        return response()->json(['status' => 'success']);
    }

    public function show(Request $request, $username)
    {
        $user = User::where('username', $username)->first();
        if (!$user) {
            return response()->json(['status' => 'not-found', 'message' => 'User Not found'], 404);
        }

        $isSelf = $request->user() instanceof User && $request->user()->id === $user->id;

        $gamesQuery = Game::where('created_by', $user->id);
        if (!$isSelf) {
            $gamesQuery->whereHas('versions');
        }
        $games = $gamesQuery
            ->withMax('versions', 'created_at')
            ->orderByDesc('versions_max_created_at')
            ->get();

        $highscores = Score::query()
            ->join('game_versions', 'game_versions.id', '=', 'scores.game_version_id')
            ->join('games', 'games.id', '=', 'game_versions.game_id')
            ->where('scores.user_id', $user->id)
            ->whereNull('games.deleted_at')
            ->selectRaw('games.id as game_id, games.slug, games.title, games.description, MAX(scores.score) as score')
            ->groupBy('games.id', 'games.slug', 'games.title', 'games.description')
            ->orderBy('games.title')
            ->get();

        return response()->json([
            'username' => $user->username,
            'registeredTimestamp' => optional($user->created_at)->toIso8601ZuluString('millisecond'),
            'authoredGames' => $games->map(fn ($g) => [
                'slug' => $g->slug,
                'title' => $g->title,
                'description' => $g->description,
            ]),
            'highscores' => $highscores->map(fn ($h) => [
                'game' => [
                    'slug' => $h->slug,
                    'title' => $h->title,
                    'description' => $h->description,
                ],
                'score' => (float) $h->score,
                'timestamp' => Score::query()
                    ->join('game_versions', 'game_versions.id', '=', 'scores.game_version_id')
                    ->where('game_versions.game_id', $h->game_id)
                    ->where('scores.user_id', $user->id)
                    ->where('scores.score', $h->score)
                    ->value('scores.created_at'),
            ]),
        ]);
    }
}