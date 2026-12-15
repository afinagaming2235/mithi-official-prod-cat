<?php
declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (!is_string($path)) {
    $path = '/';
}

$file = __DIR__ . $path;

if ($path !== '/' && is_file($file)) {
    return false;
}

if ($path !== '/' && !str_starts_with($path, '/api/') && !str_contains($path, '.')) {
    readfile(__DIR__ . '/index.html');
    return true;
}

http_response_code(404);
echo 'Not found';
return true;
