# Deploy lên Vercel

## 1. Deploy API (Next.js)

### Cách A — Vercel Dashboard (khuyên dùng)

1. Đẩy repo `student-voice` lên GitHub.
2. [vercel.com/new](https://vercel.com/new) → Import repo.
3. **Root Directory:** `apps/api`
4. Framework: Next.js (tự nhận)
5. **Environment Variables** (Production):

| Biến | Ví dụ |
|------|--------|
| `LLM_PROVIDER` | `deepseek` |
| `LLM_API_KEY` | `sk-...` |
| `LLM_MOCK` | `false` |
| `SESSION_SECRET` | chuỗi ngẫu nhiên dài |
| `GOOGLE_CLIENT_ID` | (nếu dùng Docs) |
| `GOOGLE_CLIENT_SECRET` | |
| `GOOGLE_REDIRECT_URI` | `https://TEN-BAN.vercel.app/api/auth/google/callback` |
| `API_BASE_URL` | `https://TEN-BAN.vercel.app` |

6. Deploy → copy URL production.

**URL hiện tại:** https://student-voice-beige.vercel.app

### Cách B — CLI

```powershell
cd C:\Users\duyng\student-voice\apps\api
npx vercel login
npx vercel link
npx vercel env add LLM_API_KEY
npx vercel env add SESSION_SECRET
npx vercel env add LLM_PROVIDER
npx vercel --prod
```

## 2. Google OAuth (sau khi có URL Vercel)

Google Cloud → Credentials → OAuth Web client:

- **Authorized redirect URI:**  
  `https://YOUR-APP.vercel.app/api/auth/google/callback`

Cập nhật `GOOGLE_REDIRECT_URI` và `API_BASE_URL` trên Vercel → Redeploy.

## 3. Extension trỏ API production

`apps/extension/.env.production`:

```env
VITE_API_URL=https://YOUR-APP.vercel.app
```

Build extension:

```powershell
cd C:\Users\duyng\student-voice
npm run build:extension:prod
```

Load Chrome: `apps\extension\.output\chrome-mv3`

## 4. Kiểm tra

```powershell
curl -X POST https://YOUR-APP.vercel.app/api/humanize `
  -H "Content-Type: application/json" `
  -d "{\"text\":\"Tóm lại, giáo dục quan trọng.\",\"field\":\"tu_luan\",\"noiseLevel\":0.35}"
```

Thấy JSON có `text` và `provider: deepseek` → OK.
