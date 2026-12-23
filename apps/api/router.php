<?php
// Tariq AI - API Router
header('Content-Type: application/json; charset=utf-8');

 = ['REQUEST_URI'];
 = ['REQUEST_METHOD'];

if (strpos(, '/api/health') !== false) {
    echo json_encode([
        'status' => 'ok',
        'service' => 'Tariq AI Backend',
        'timestamp' => date('c')
    ]);
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'Endpoint not found']);
?>
