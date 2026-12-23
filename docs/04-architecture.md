# ৪. আর্কিটেকচার, ডাটাবেস ও API

## প্রযুক্তি

| অংশ | প্রস্তাব | কেন |
|---|---|---|
| ফ্রন্টএন্ড | Next.js (React) + Tailwind | React-এই কাজ, সঙ্গে হোম পেজের SEO ভালো হয় |
| ব্যাকএন্ড | Node.js + TypeScript (Fastify) | ফ্রন্টএন্ড ও ব্যাকএন্ড একই ভাষায় |
| ডাটাবেস | PostgreSQL | ইউজার, চ্যাট ও খরচের হিসাব |
| লিমিট ও ক্যাশ | Redis | দ্রুত গোনা |
| সার্ভার | VPS + Docker + Nginx | ব্যাকএন্ড সব সময় চালু রাখতে হয়, উত্তর স্ট্রিম করতে হয় |

সাধারণ শেয়ার্ড হোস্টিং এই ব্যাকএন্ডের জন্য সুবিধার নয়, কারণ সেখানে Redis ও সব সময় চলা প্রসেস সাধারণত পাওয়া যায় না।

## এআই প্রোভাইডারের সঙ্গে সংযোগ

| পথ | সুবিধা | অসুবিধা |
|---|---|---|
| **OpenRouter** | এক key দিয়ে সব মডেল, দ্রুত শুরু | ক্রেডিট কিনতে বাড়তি ফি, ডেটা আরেকটি কোম্পানির মধ্য দিয়ে যায় |
| **সরাসরি প্রতিটি API** | বাড়তি ফি নেই, পূর্ণ নিয়ন্ত্রণ | তিন জায়গায় অ্যাকাউন্ট, বিল ও key |
| **LiteLLM (নিজের সার্ভারে)** | নিজের নিয়ন্ত্রণে গেটওয়ে | আরেকটা সার্ভিস চালানো ও আপডেট রাখা |

**প্রস্তাব:** প্রথম ভার্সন OpenRouter দিয়ে। কোডে নিজস্ব `Provider` ইন্টারফেস থাকবে, তাই ইউজার বাড়লে সরাসরি API-তে যেতে বাকি কোড বদলাতে হবে না।

LiteLLM নিলে নির্দিষ্ট ভার্সন বেঁধে রাখতে হবে। অক্টোবর ২০২৬-এ এর 1.107.0 রিলিজে ক্ষতিকর কোড ঢুকেছিল বলে [রিপোর্ট](https://www.requesty.ai/blog/litellm-vs-openrouter.md) আছে।

```ts
interface Provider {
  stream(model: ModelConfig, messages: Message[], maxOutputTokens: number): AsyncIterable<Chunk>;
}
// শেষ Chunk-এ থাকবে: inputTokens, cachedTokens, outputTokens
```

## ফোল্ডার

```text
apps/
  web/          # ইউজারের ওয়েবসাইট
  admin/        # অ্যাডমিন প্যানেল
  api/
    auth/  limits/  budget/  router/  providers/  skills/  usage/
packages/
  shared/       # একই টাইপ সব জায়গায়
docs/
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
DATABASE_URL=
REDIS_URL=
SESSION_SECRET=
KEY_ENCRYPTION_SECRET=
OPENROUTER_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```
