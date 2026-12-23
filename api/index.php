<?php
declare(strict_types=1);

require __DIR__ . '/src/app.php';

handle($_SERVER['REQUEST_METHOD'] ?? 'GET', (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
