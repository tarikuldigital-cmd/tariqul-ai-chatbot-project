# ৪. আর্কিটেকচার, ডাটাবেস ও API

> **এটা পুরোনো PHP পরিকল্পনা।** চালু সাইট Node.js, React ও MySQL দিয়ে চলে। এখনকার বিবরণ [ARCHITECTURE.md](../ARCHITECTURE.md) ও [সেটিং](15-agent-credentials-and-patches.md) পাতায়।

## প্রযুক্তি

মালিকের সিদ্ধান্ত: **PHP ও MySQL**। PostgreSQL ব্যবহার হবে না।

| অংশ | প্রযুক্তি | কেন |
|---|---|---|
| ব্যাকএন্ড | PHP 8.3 | বর্তমান Hostinger প্ল্যানেই চলে, আলাদা সার্ভার লাগে না |
| ডাটাবেস | MySQL (InnoDB, `utf8mb4`) | ইউজার, চ্যাট, লিমিট, খরচ ও ক্যাশ সব এখানেই |
| ফ্রন্টএন্ড | React + Vite + Tailwind (প্রস্তাব) | বিল্ড হয়ে সাধারণ ফাইল হয়, PHP হোস্টিংয়েই চলে |
| ডিপ্লয় | GitHub Actions, তারপর Hostinger | `main`-এ গেলেই নিজে থেকে প্রকাশ |

Redis নেই। দৈনিক লিমিট ও বাজেট MySQL-এর ট্রানজ্যাকশনে সারি লক করে (`SELECT ... FOR UPDATE`) গুনতে হবে, যাতে একসঙ্গে অনেক অনুরোধ এলেও লিমিট পার না হয়।

### শেয়ার্ড হোস্টিংয়ের সীমা

উত্তর স্ট্রিম হওয়ার পুরো সময়টা একটা PHP প্রসেস ব্যস্ত থাকে, আর শেয়ার্ড প্ল্যানে একসঙ্গে চলা প্রসেসের সংখ্যা সীমিত। একই অ্যাকাউন্টে মালিকের অন্য সাইটও চলে। তাই:

- একসঙ্গে কতগুলো উত্তর চলবে তার সীমা থাকবে (অ্যাডমিন সেটিং), বেশি হলে "একটু পরে চেষ্টা করুন"
- প্রতি উত্তরের সর্বোচ্চ সময় ৬০ সেকেন্ড
- MySQL সংযোগ খোলা রেখে এআইয়ের উত্তরের জন্য অপেক্ষা করা যাবে না
- পরীক্ষামূলক চালুর সময় মেপে দেখা হবে, দরকার হলে VPS-এ যাওয়া। PHP ও MySQL দুটোই সেখানে একইভাবে চলবে

## এআই প্রোভাইডারের সঙ্গে সংযোগ

| পথ | সুবিধা | অসুবিধা |
|---|---|---|
| **OpenRouter** | এক key দিয়ে সব মডেল, দ্রুত শুরু | ক্রেডিট কিনতে বাড়তি ফি, ডেটা আরেকটি কোম্পানির মধ্য দিয়ে যায় |
| **সরাসরি প্রতিটি API** | বাড়তি ফি নেই, পূর্ণ নিয়ন্ত্রণ | তিন জায়গায় অ্যাকাউন্ট, বিল ও key |
| **LiteLLM (নিজের সার্ভারে)** | নিজের নিয়ন্ত্রণে গেটওয়ে | আরেকটা সার্ভিস চালানো ও আপডেট রাখা |

**প্রস্তাব:** প্রথম ভার্সন OpenRouter দিয়ে। কোডে নিজস্ব `Provider` ইন্টারফেস থাকবে, তাই ইউজার বাড়লে সরাসরি API-তে যেতে বাকি কোড বদলাতে হবে না।

LiteLLM নিলে নির্দিষ্ট ভার্সন বেঁধে রাখতে হবে। অক্টোবর ২০২৬-এ এর 1.107.0 রিলিজে ক্ষতিকর কোড ঢুকেছিল বলে [রিপোর্ট](https://www.requesty.ai/blog/litellm-vs-openrouter.md) আছে।

```php
interface Provider
{
    /** @return Generator<Chunk> শেষ Chunk-এ inputTokens, cachedTokens, outputTokens থাকবে */
    public function stream(ModelConfig $model, array $messages, int $maxOutputTokens): Generator;
}
```

## ফোল্ডার

```text
api/                 # PHP ব্যাকএন্ড (এজেন্ট A)
  index.php          # একমাত্র প্রবেশপথ
  src/               # লজিক, ব্রাউজার থেকে খোলা যায় না
  tests/
database/migrations/ # MySQL, নম্বর দেওয়া SQL ফাইল (A)
web/                 # ওয়েবসাইট ও অ্যাডমিন (এজেন্ট B)
contracts/           # API চুক্তি, JSON উদাহরণ (দুজন)
scripts/             # test.sh, build-live.sh, check-team.sh (A)
docs/  team/
```

## ডাটাবেস

| টেবিল | মূল কলাম |
|---|---|
| `users` | id, email, name, role, status, created_at |
| `chats` | id, user_id, title, skill_id, created_at, deleted_at |
| `messages` | id, chat_id, role, content, model_id, feedback, created_at |
| `usage_logs` | id, user_id, message_id, model_id, input_tokens, cached_tokens, output_tokens, cost_usd, latency_ms, status |
| `providers` | id, name, enabled, key_encrypted, key_last4 |
| `models` | id, provider_id, api_name, input_price, output_price, enabled |
| `routes` | id, category, difficulty, primary_model_id, fallback_model_id, max_output_tokens |
| `skills` | id, name, version, instructions, preferred_model_id, published |
| `limits` | role, messages_per_day, deep_per_day, merge_per_day |
| `settings` | key, value |
| `audit_logs` | id, admin_id, action, target, created_at |

"মিলিয়ে উত্তর"-এ এক মেসেজে ৪টা `usage_logs` হবে, তিন এআই ও সমন্বয়কারীর জন্য।

## API

| পথ | কাজ |
|---|---|
| `POST /api/chats` | নতুন চ্যাট |
| `GET /api/chats` | চ্যাটের তালিকা |
| `GET /api/chats/:id` | একটি চ্যাটের সব মেসেজ |
| `DELETE /api/chats/:id` | চ্যাট মোছা |
| `POST /api/chats/:id/messages` | প্রশ্ন পাঠানো, উত্তর স্ট্রিম হয়ে আসে |
| `POST /api/messages/:id/feedback` | লাইক বা ডিসলাইক |
| `GET /api/skills` | স্কিলের তালিকা |
| `GET /api/me/usage` | আজ কতটা বাকি |
| `/api/admin/*` | অ্যাডমিনের সব কাজ, আলাদা অনুমতি লাগবে |

## সেটিং ফাইল

আসল key কখনো GitHub-এ যাবে না। রিপোতে শুধু খালি `.env.example` থাকবে।

```env
DB_HOST=127.0.0.1
DB_NAME=
DB_USER=
DB_PASSWORD=
KEY_ENCRYPTION_SECRET=
OPENROUTER_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```
