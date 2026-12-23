<?php
// FreeLLMAPI Gateway Client for Tariq AI
// Connected to ai.bunonfabrics.com

class FreeLLMClient {
    private  = 'https://ai.bunonfabrics.com/v1';
    private ;

    public function __construct( = null) {
        ->apiKey =  ?: getenv('FREED_LLM_API_KEY');
    }

    public function chatCompletion(,  = 'auto',  = false,  = 2048) {
         = ->baseUrl . '/chat/completions';
        
         = [
            'model' => ,
            'messages' => ,
            'stream' => ,
            'max_tokens' => 
        ];

         = curl_init();
        curl_setopt(, CURLOPT_RETURNTRANSFER, true);
        curl_setopt(, CURLOPT_POST, true);
        curl_setopt(, CURLOPT_POSTFIELDS, json_encode());
        curl_setopt(, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Authorization: Bearer ' . ->apiKey
        ]);

         = curl_exec();
         = curl_getinfo(, CURLINFO_HTTP_CODE);
        curl_close();

        if ( !== 200) {
            return ['error' => true, 'code' => , 'message' => ];
        }

        return json_decode(, true);
    }
}
?>
