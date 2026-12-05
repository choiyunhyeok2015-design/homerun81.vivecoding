# homerun81 — Cloudflare AI 바이브코딩 작업실

아이디어를 자연어로 입력하면 AI가 코드를 작성해 주는 웹앱입니다. Google 로그인을 위해 Supabase Auth를 사용하고, Cloudflare Workers AI를 기본 무료 모델로 연결했습니다. Gemini는 API 키를 추가하면 선택해 사용할 수 있습니다.

## 로컬 실행

```bash
npm install
cp .env.example .env
npm run dev
```

`.env.example`에는 브라우저에서 사용하도록 설계된 Supabase URL과 publishable key만 들어 있습니다. Supabase `service_role` 키나 Gemini API 키를 `VITE_` 변수로 넣지 마세요.

## Supabase Google 로그인 설정

1. Supabase 대시보드에서 **Authentication → Providers → Google**을 활성화하고 Google OAuth Client ID/Secret을 입력합니다.
2. Google Cloud Console의 OAuth 클라이언트에서 Supabase가 표시하는 callback URL을 승인된 리디렉션 URI로 추가합니다. 일반 형식은 `https://<project-ref>.supabase.co/auth/v1/callback`입니다.
3. Supabase **Authentication → URL Configuration**에서 Site URL을 배포된 `https://<worker-name>.<account-subdomain>.workers.dev` 주소로 설정하고, Redirect URLs에도 그 주소를 추가합니다. 로컬은 `http://localhost:5173`을 허용합니다.

## Cloudflare 배포

이 프로젝트는 Vite 정적 앱과 API Worker를 함께 배포하는 Cloudflare Worker입니다. Worker 설정에는 정적 자산과 Cloudflare Workers AI binding이 포함되어 있습니다.

```bash
npm install
npx wrangler login
npm run deploy
```

배포 후 Wrangler가 출력한 `workers.dev` 주소를 Supabase URL Configuration의 Site URL 및 Redirect URLs에 등록하세요. GitHub 저장소를 연결할 때는 빌드 명령 `npm run build`, 배포 명령 `npx wrangler deploy`를 사용하고, `wrangler.jsonc`가 있는 저장소 루트를 프로젝트 디렉터리로 지정합니다.

Cloudflare Workers AI의 무료 사용량/제한은 계정과 시점에 따라 달라질 수 있으며 무제한을 의미하지 않습니다. Cloudflare AI는 기본으로 활성화되어 있고, 추가 Gemini API 키 없이 사용할 수 있도록 구성했습니다.

## Gemini 선택 사용

Gemini는 Google AI Studio에서 발급한 API 키가 필요합니다. 키를 저장소나 프런트엔드 환경 변수에 넣지 말고 Cloudflare Worker secret으로 등록합니다.

```bash
npx wrangler secret put GEMINI_API_KEY
```

앱의 모델 선택에서 **Gemini**를 고르면 Worker가 서버에서 Gemini API를 호출합니다. Gemini 무료 사용 가능 여부와 한도는 Google 계정 및 현재 정책에 따릅니다.
