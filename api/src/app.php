<?php
declare(strict_types=1);

// Starter API. It only proves that hosting, deployment and streaming work.

function respond(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
}

function handle(string $method, string $path): void
{
    if ($method !== 'GET') {
        respond(405, ['error' => ['code' => 'method_not_allowed']]);
        return;
    }
    match ($path) {
        '/api/health' => respond(200, ['status' => 'ok', 'app' => 'tariq-ai', 'version' => version()]),
        '/api/stream-test' => streamTest(),
        default => respond(404, ['error' => ['code' => 'not_found']]),
    };
}

// The commit that is live, written by scripts/build-live.sh.
function version(): string
{
    return trim((string) @file_get_contents(__DIR__ . '/version.txt')) ?: 'dev';
}

// Sends five lines slowly. If they arrive one by one, the host does not buffer streamed answers.
function streamTest(): void
{
    header('Content-Type: text/event-stream; charset=utf-8');
    header('Cache-Control: no-cache, no-transform');
    header('X-Accel-Buffering: no');
    while (ob_get_level() > 0) {
        ob_end_flush();
    }
    for ($i = 1; $i <= 5 && !connection_aborted(); $i++) {
        echo "data: $i\n\n";
        flush();
        usleep(300_000);
    }
}
