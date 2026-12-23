<?php declare(strict_types=1);

// FreeLLMAPI Gateway Client for Tariq AI
// Connected to ai.bunonfabrics.com

class FreeLLMClient {
    private string $baseUrl = 'https://ai.bunonfabrics.com/v1';
    private ?string $apiKey;

    public function __construct(?string $apiKey = null) {
        $this->apiKey = $apiKey ?: (is_string(getenv('FREED_LLM_API_KEY')) ? getenv('FREED_LLM_API_KEY') : null);
    }

    /**
     * @param array<int, array{role: string, content: string}> $messages
     * @return array<string, mixed>|false
     */
    public function chatCompletion(array $messages, string $model = 'auto', bool $stream = false, int $maxTokens = 2048) {
        $url = $this->baseUrl . '/chat/completions';

        $payload = [
            'model' => $model,
            'messages' => $messages,
            'stream' => $stream,
            'max_tokens' => $maxTokens
        ];

        $ch = curl_init($url);
        if ($ch === false) {
            return ['error' => true, 'message' => 'Failed to initialize cURL'];
        }

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Authorization: Bearer ' . ($this->apiKey ?? '')
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode !== 200 || $response === false) {
            return ['error' => true, 'code' => $httpCode, 'message' => is_string($response) ? $response : 'cURL execution failed'];
        }

        $decoded = json_decode($response, true);
        return is_array($decoded) ? $decoded : ['error' => true, 'message' => 'Invalid JSON response'];
    }
}
