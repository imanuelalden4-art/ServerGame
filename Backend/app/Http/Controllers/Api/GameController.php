<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Game;
use App\Models\GameVersion;
use App\Models\Score;
use App\Models\User;
use App\Support\Validate;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use ZipArchive;

class GameController extends Controller
{
    // ---------- helper ----------

    private function notFound()
    {
        return response()->json(['status' => 'not-found', 'message' => 'Not found'], 404);
    }

    private function notAuthor()
    {
        return response()->json(['status' => 'forbidden', 'message' => 'You are not the game author'], 403);
    }

    private function text(string $msg, int $code)
    {
        return response($msg, $code)->header('Content-Type', 'text/plain');
    }

    private function iso($value)
    {
        return $value ? Carbon::parse($value)->toIso8601ZuluString('millisecond') : null;
    }

    private function isAuthor(Request $request, Game $game): bool
    {
        $u = $request->user();
        return $u instanceof User && (int) $u->id === (int) $game->created_by;
    }

    private function latestVersion(Game $game): ?GameVersion
    {
        return $game->versions()->orderByRaw('CAST(version AS UNSIGNED) DESC')->first();
    }

    private function thumbnail(string $slug, $version): ?string
    {
        if (!$version) {
            return null;
        }
        $path = public_path("games/{$slug}/{$version}/thumbnail.png");
        return file_exists($path) ? "/games/{$slug}/{$version}/thumbnail.png" : null;
    }

    private function scoreCount(Game $game): int
    {
        return Score::join('game_versions', 'game_versions.id', '=', 'scores.game_version_id')
            ->where('game_versions.game_id', $game->id)
            ->count();
    }

    // ---------- GET /games ----------

    public function index(Request $request)
    {
        $page = max(0, (int) $request->query('page', 0));
        $size = (int) $request->query('size', 10);
        if ($size < 1) {
            $size = 10;
        }

        $sortBy = $request->query('sortBy', 'title');
        if (!in_array($sortBy, ['title', 'popular', 'uploaddate'])) {
            $sortBy = 'title';
        }
        $sortDir = strtolower($request->query('sortDir', 'asc')) === 'desc' ? 'desc' : 'asc';

        $column = [
            'title' => 'games.title',
            'popular' => 'score_count',
            'uploaddate' => 'upload_ts',
        ][$sortBy];

        // Game tanpa versi tidak ikut dihitung
        $total = Game::whereHas('versions')->count();

        $games = Game::whereHas('versions')
            ->with('author')
            ->select('games.*')
            ->selectRaw('(select count(*) from scores s join game_versions gv on gv.id = s.game_version_id where gv.game_id = games.id) as score_count')
            ->selectRaw('(select max(gv.created_at) from game_versions gv where gv.game_id = games.id and gv.deleted_at is null) as upload_ts')
            ->orderBy($column, $sortDir)
            ->orderBy('games.id')
            ->skip($page * $size)
            ->take($size)
            ->get();

        $content = $games->map(function ($g) {
            $latest = $this->latestVersion($g);
            return [
                'slug' => $g->slug,
                'title' => $g->title,
                'description' => $g->description,
                'thumbnail' => $this->thumbnail($g->slug, $latest?->version),
                'uploadTimestamp' => $this->iso($g->upload_ts),
                'author' => $g->author?->username,
                'scoreCount' => (int) $g->score_count,
            ];
        });

        return response()->json([
            'page' => $page,
            'size' => $games->count(),
            'totalElements' => $total,
            'content' => $content,
        ]);
    }

    // ---------- POST /games ----------

    public function store(Request $request)
    {
        if (!($request->user() instanceof User)) {
            return response()->json(['status' => 'forbidden', 'message' => 'Only users can create games'], 403);
        }

        $title = $request->input('title');
        $description = $request->input('description');

        $violations = Validate::check(['title' => $title], [
            'title' => ['required' => true, 'min' => 3, 'max' => 60],
        ]);
        if (!$request->has('description')) {
            $violations['description'] = ['message' => 'required'];
        } elseif (mb_strlen((string) $description) > 200) {
            $violations['description'] = ['message' => 'must be at most 200 characters long'];
        }
        if ($violations) {
            return Validate::fail($violations);
        }

        $slug = Str::slug($title);
        if ($slug === '' || Game::withTrashed()->where('slug', $slug)->exists()) {
            return response()->json(['status' => 'invalid', 'slug' => 'Game title already exists'], 400);
        }

        $game = Game::create([
            'title' => $title,
            'slug' => $slug,
            'description' => (string) $description,
            'created_by' => $request->user()->id,
        ]);

        return response()->json(['status' => 'success', 'slug' => $game->slug], 201);
    }

    // ---------- GET /games/:slug ----------

    public function show($slug)
    {
        $game = Game::with('author')->where('slug', $slug)->first();
        if (!$game) {
            return $this->notFound();
        }

        $latest = $this->latestVersion($game);

        return response()->json([
            'slug' => $game->slug,
            'title' => $game->title,
            'description' => $game->description,
            'thumbnail' => $this->thumbnail($game->slug, $latest?->version),
            'uploadTimestamp' => $this->iso($latest?->created_at),
            'author' => $game->author?->username,
            'scoreCount' => $this->scoreCount($game),
            'gamePath' => $latest ? "/games/{$game->slug}/{$latest->version}/" : null,
        ]);
    }

    // ---------- PUT /games/:slug ----------

    public function update(Request $request, $slug)
    {
        $game = Game::where('slug', $slug)->first();
        if (!$game) {
            return $this->notFound();
        }
        if (!$this->isAuthor($request, $game)) {
            return $this->notAuthor();
        }

        $title = $request->input('title');
        $description = $request->input('description');

        $violations = Validate::check(['title' => $title], [
            'title' => ['required' => true, 'min' => 3, 'max' => 60],
        ]);
        if (!$request->has('description')) {
            $violations['description'] = ['message' => 'required'];
        } elseif (mb_strlen((string) $description) > 200) {
            $violations['description'] = ['message' => 'must be at most 200 characters long'];
        }
        if ($violations) {
            return Validate::fail($violations);
        }

        // slug tidak ikut berubah
        $game->update(['title' => $title, 'description' => (string) $description]);

        return response()->json(['status' => 'success'], 200);
    }

    // ---------- DELETE /games/:slug ----------

    public function destroy(Request $request, $slug)
    {
        $game = Game::where('slug', $slug)->first();
        if (!$game) {
            return $this->notFound();
        }
        if (!$this->isAuthor($request, $game)) {
            return $this->notAuthor();
        }

        DB::transaction(function () use ($game) {
            $versionIds = GameVersion::withTrashed()->where('game_id', $game->id)->pluck('id');
            Score::whereIn('game_version_id', $versionIds)->delete();
            GameVersion::withTrashed()->where('game_id', $game->id)->forceDelete();
            $game->forceDelete();
        });

        File::deleteDirectory(public_path("games/{$slug}"));

        return response()->noContent();
    }

    // ---------- POST /games/:slug/upload ----------

    public function upload(Request $request, $slug)
    {
        $game = Game::where('slug', $slug)->first();
        if (!$game) {
            return $this->text('Game not found', 404);
        }
        if (!$this->isAuthor($request, $game)) {
            return $this->text('User is not author of the game', 403);
        }

        $file = $request->file('zipfile');
        if (!$file || !$file->isValid()) {
            return $this->text('Missing or invalid zipfile', 400);
        }
        if (!class_exists(ZipArchive::class)) {
            return $this->text('Server has no zip support', 500);
        }

        $last = GameVersion::withTrashed()
            ->where('game_id', $game->id)
            ->max(DB::raw('CAST(version AS UNSIGNED)'));
        $next = ((int) $last) + 1;

        $dir = public_path("games/{$game->slug}/{$next}");
        File::ensureDirectoryExists($dir);

        $zip = new ZipArchive();
        if ($zip->open($file->getRealPath()) !== true) {
            File::deleteDirectory($dir);
            return $this->text('File is not a valid zip', 400);
        }
        $zip->extractTo($dir);
        $zip->close();

        GameVersion::create([
            'game_id' => $game->id,
            'version' => (string) $next,
            'storage_path' => "/games/{$game->slug}/{$next}/",
        ]);

        return response()->json(['status' => 'success'], 200);
    }

    // ---------- GET /games/:slug/scores ----------

    public function scores($slug)
    {
        $game = Game::where('slug', $slug)->first();
        if (!$game) {
            return $this->notFound();
        }

        $rows = Score::join('game_versions', 'game_versions.id', '=', 'scores.game_version_id')
            ->join('users', 'users.id', '=', 'scores.user_id')
            ->where('game_versions.game_id', $game->id)
            ->orderByDesc('scores.score')
            ->orderBy('scores.id')
            ->select('users.username', 'scores.score', 'scores.created_at')
            ->get()
            ->unique('username') // ambil skor tertinggi tiap player
            ->values();

        return response()->json([
            'scores' => $rows->map(fn ($r) => [
                'username' => $r->username,
                'score' => (float) $r->score,
                'timestamp' => $this->iso($r->created_at),
            ]),
        ]);
    }

    // ---------- POST /games/:slug/scores ----------

    public function postScore(Request $request, $slug)
    {
        $game = Game::where('slug', $slug)->first();
        $latest = $game ? $this->latestVersion($game) : null;
        if (!$game || !$latest) {
            return $this->notFound();
        }
        if (!($request->user() instanceof User)) {
            return response()->json(['status' => 'forbidden', 'message' => 'Only users can submit scores'], 403);
        }

        $score = $request->input('score');
        if ($score === null || $score === '') {
            return Validate::fail(['score' => ['message' => 'required']]);
        }
        if (!is_numeric($score)) {
            return Validate::fail(['score' => ['message' => 'must be a number']]);
        }

        Score::create([
            'user_id' => $request->user()->id,
            'game_version_id' => $latest->id,
            'score' => $score,
        ]);

        return response()->json(['status' => 'success'], 201);
    }
}