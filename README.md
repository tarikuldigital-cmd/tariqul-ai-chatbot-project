# Tariq AI

সহজ বাংলায় ফ্রি এআই চ্যাটবট: [ai.tariqul.digital](https://ai.tariqul.digital)

| অংশ | প্রযুক্তি |
|---|---|
| ওয়েবসাইট | React, Vite, Tailwind CSS (`src/`) |
| সার্ভার | Node.js 22, Express (`server.ts`, `server/`) |
| ডাটাবেস | MySQL |
| লগইন | Firebase Authentication, শুধু Google |
| এআই | OpenAI-এর মতো API-র গেটওয়ে, বিকল্প Gemini |

## নিজের কম্পিউটারে চালানো

```bash
npm install
cp .env.example .env    # মান বসান, এই ফাইল কখনো GitHub-এ দেবেন না
set -a; . ./.env; set +a
npm run dev             # http://localhost:3000
```

## আরও পড়ুন

- [ARCHITECTURE.md](ARCHITECTURE.md): কোড কীভাবে সাজানো, সব API
- [AGENTS.md](AGENTS.md): এআই এজেন্টের নিয়ম
- [TEAMWORK.md](TEAMWORK.md): দুজনের কাজের ভাগ
- [docs/15](docs/15-agent-credentials-and-patches.md): সেটিং ও গোপন তথ্যের জায়গা

`main`-এ মিশলেই সাইটে চলে যায়, তাই আগে আলাদা ব্রাঞ্চ ও pull request।
