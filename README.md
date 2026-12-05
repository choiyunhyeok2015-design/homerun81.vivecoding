# homerun81 — 로그인 없는 AI 바이브코딩 작업실

로그인 없이 웹 UI를 사용할 수 있습니다. 대화는 현재 브라우저 메모리에만 보관되며 새로고침/브라우저 종료 후 유지되지 않습니다. 프런트엔드는 Vite 정적 사이트라 GitHub Pages와 다른 정적 호스팅에 배포할 수 있습니다.

## 로컬 개발

```bash
npm install
npm run dev
```

## GitHub Pages

저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정한 뒤, 정적 빌드 명령 `npm run build`와 출력 폴더 `dist`를 사용하는 Actions 워크플로로 배포하세요. Pages는 프런트엔드만 호스팅하며 AI API는 별도로 배포해야 합니다.

## AI 채팅 API

브라우저는 `POST /api/chat`을 호출합니다. 기본 구현은 `worker/index.ts`의 Cloudflare Worker로, Workers AI를 사용합니다. 프런트엔드를 다른 도메인/정적 호스팅에 둘 경우 `VITE_API_BASE_URL`에 Worker origin을 설정해 빌드하고, 백엔드에서 해당 도메인에 대한 CORS를 허용해야 합니다.

```bash
npm install
npx wrangler login
npm run deploy
```

Gemini를 쓰려면 Cloudflare Worker secret으로 API 키를 설정합니다. API 키를 프런트엔드에 넣지 마세요.

```bash
npx wrangler secret put GEMINI_API_KEY
```

로그인이 제거되어 채팅 API는 공개됩니다. Worker endpoint는 누구나 호출할 수 있으므로, 공개 배포 전 Cloudflare Rate Limiting/Turnstile 등을 설정하고 AI 사용량을 모니터링하세요. 무료 사용량과 제한은 공급자 계정 및 정책에 따라 달라집니다.
