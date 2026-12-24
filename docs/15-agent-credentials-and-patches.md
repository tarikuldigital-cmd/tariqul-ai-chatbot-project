# ১৫. সেটিং, গোপন তথ্য ও কোথায় বদলাতে হয়

২৪ ডিসেম্বর ২০২৬-এর কোড দেখে লেখা। এখানে শুধু নাম আছে, কোনো গোপন মান নেই। মান বসে Hostinger-এর Node.js অ্যাপের Environment variables-এ।

## সার্ভারের সেটিং

| নাম | লাগবেই? | কাজ | কোডে কোথায় |
|---|---|---|---|
| `NODE_ENV` | হ্যাঁ, `production` | `development` হলে Vite-এর ডেভ সার্ভার চলে | `server.ts` |
| `PORT` | হোস্টিং নিজে দেয় | সার্ভারের পোর্ট | `server.ts` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | হ্যাঁ | MySQL সংযোগ | `server/db.ts` |
| `OWNER_EMAIL` | হ্যাঁ | এই যাচাই করা Google ইমেইল অ্যাডমিন হয়। খালি থাকলে কেউ অ্যাডমিন হয় না | `server/store.ts` |
| `KEY_ENCRYPTION_SECRET` | হ্যাঁ, কমপক্ষে ১৬ অক্ষর | অ্যাডমিন প্যানেলে দেওয়া API key এনক্রিপ্ট করে। বদলালে জমা key আর পড়া যাবে না | `server/store.ts` |
| `UNIFIED_BASE_URL` | না | গেটওয়ের ঠিকানা, পাবলিক `https` হতে হবে | `server/store.ts` |
| `UNIFIED_API_KEY` | এটা অথবা অ্যাডমিন প্যানেলের key | গেটওয়ের key | `server/store.ts` |
| `GEMINI_API_KEY` | না | গেটওয়ে না চললে বিকল্প | `server/ai.ts` |
| `TRUST_PROXY_HOPS` | না, স্বাভাবিক মান `1` | অতিথির আসল ঠিকানা চেনা। Hostinger-এ `1` ঠিক আছে, যাচাই করা হয়েছে | `server.ts` |

**কোডে নেই:** `ADMIN_EMAILS`, `DEV_ADMIN_BYPASS`, `videoGenHook`, `musicGenHook`, `streamResumeHook`। আরেকজনকে অ্যাডমিন করতে অ্যাডমিন প্যানেলের "ইউজার" পাতা ব্যবহার করুন। লগইন এড়ানোর পথ ইচ্ছা করেই নেই। ভিডিও বা মিউজিকের মতো খরচের ফিচার যোগ হলে শুরুতে বন্ধ (`false`) থাকবে।

## Firebase

Firebase শুধু Google লগইনের জন্য। চ্যাট, ইউজার ও সেটিং সব MySQL-এ।

- প্রজেক্ট `ai-tariq`, সেটিং `firebase-applet-config.json`-এ। এর `apiKey` গোপন নয়, ব্রাউজারে এমনিতেই যায়।
- Google Cloud-এ এই key-তে "HTTP referrer" সীমা দেবেন না, দিলে সার্ভারের লগইন যাচাই বন্ধ হবে।
- নতুন ঠিকানায় সাইট চালালে Authentication, Settings, Authorized domains-এ সেটা যোগ করতে হবে।
- `firestore.rules` সব পড়া ও লেখা বন্ধ রাখে। Firestore ব্যবহার হয় না; কখনো ডাটাবেস খুললে এই নিয়মটা Firebase Console-এ বসাতে হবে।

## কোথায় কী বদলাবেন

| বদলাতে চাইলে | ফাইল |
|---|---|
| ডাটাবেসের টেবিল | `server/db.ts` (`SCHEMA`) |
| লিমিট, বাজেট, চ্যাট, স্কিল | `server/store.ts`, সঙ্গে `server/store.test.ts` |
| এআই প্রোভাইডার, বিকল্প, আবার চেষ্টা | `server/ai.ts`, সঙ্গে `server/ai.test.ts` |
| API রুট | `server.ts`, সঙ্গে `ARCHITECTURE.md` |
| অ্যাপের নাম, আইকন, অফলাইন ফাইল | `vite.config.ts`, `public/` |

## প্রকাশের আগে ও পরে

```bash
npm test               # DB_NAME-এ "test" আছে এমন খালি MySQL ডাটাবেস লাগে
npx tsc --noEmit
npm run build
./scripts/smoke.sh https://ai.tariqul.digital   # প্রকাশের পর, এআইয়ের খরচ হয় না
```

ফিরে যেতে হলে GitHub-এ সেই pull request-এর "Revert" চাপুন ও নতুন pull request মার্জ করুন। Hostinger আগের কোড আবার বিল্ড করবে। ডাটাবেস এতে বদলায় না।
