import { useEffect, useRef, useState } from 'react';
import { createClient, type Session } from '@supabase/supabase-js';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type Provider = 'cloudflare' | 'gemini';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const suggestions = [
  '할 일 관리 웹앱을 만들어줘',
  '랜딩 페이지의 히어로 섹션을 작성해줘',
  '이 코드를 더 읽기 쉽게 리팩터링해줘',
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [provider, setProvider] = useState<Provider>('cloudflare');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages, busy]);

  async function signIn() {
    if (!supabase) {
      setError('Supabase 설정이 없습니다. README의 환경 변수 설정을 먼저 완료해 주세요.');
      return;
    }
    setError('');
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (authError) setError(authError.message);
  }

  async function sendMessage(text = prompt) {
    const content = text.trim();
    if (!content || busy || !session) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setPrompt('');
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: nextMessages, provider }),
      });
      const result = await response.json() as { reply?: string; error?: string };
      if (!response.ok) throw new Error(result.error || 'AI 응답을 가져오지 못했습니다.');
      setMessages([...nextMessages, { role: 'assistant', content: result.reply || '응답이 비어 있습니다.' }]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : '요청 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  if (!authReady) return <div className="loading-screen"><span className="brand-mark">h</span><p>작업실을 준비하고 있어요...</p></div>;

  if (!session) return (
    <main className="login-screen">
      <div className="login-card">
        <div className="brand-lockup"><span className="brand-mark">h</span><span>homerun<span className="brand-number">81</span></span></div>
        <div className="eyebrow">YOUR AI BUILDING STUDIO</div>
        <h1>떠오른 아이디어,<br /><span>바로 만들어봐요.</span></h1>
        <p className="login-copy">자연어로 말하면 AI가 함께 설계하고 코드를 작성하는 나만의 바이브코딩 작업실.</p>
        <button className="google-button" onClick={signIn}>
          <GoogleIcon /> Google로 계속하기
        </button>
        {error && <p className="error-message">{error}</p>}
        <p className="login-footnote">계속하면 서비스 이용에 동의하는 것으로 간주됩니다.</p>
      </div>
      <div className="login-orbit orbit-one" /><div className="login-orbit orbit-two" />
    </main>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand-lockup" href="/" aria-label="homerun81 홈"><span className="brand-mark">h</span><span>homerun<span className="brand-number">81</span></span></a>
        <button className="new-chat" onClick={() => { setMessages([]); setError(''); }}><span>＋</span> 새 작업 시작</button>
        <div className="sidebar-caption">작업 공간</div>
        <div className="sidebar-item active"><span className="sidebar-icon">◈</span> AI 바이브코딩</div>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-dot" /><div><strong>무료 AI 모드</strong><small>Cloudflare Workers AI</small></div></div>
          <div className="profile-row"><div className="avatar">{session.user.email?.[0]?.toUpperCase() || 'U'}</div><div className="profile-text"><strong>{session.user.user_metadata.full_name || '내 계정'}</strong><small>{session.user.email}</small></div><button className="logout-button" onClick={() => void supabase?.auth.signOut()} aria-label="로그아웃">↗</button></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar"><div className="breadcrumb">작업실 <span>/</span> <strong>새 프로젝트</strong></div><div className="topbar-right"><span className="status-dot" /> Cloudflare 연결 준비됨</div></header>
        <section className={`workspace ${messages.length ? 'has-messages' : ''}`}>
          {messages.length === 0 ? <div className="welcome-block">
            <div className="sparkle">✳</div><p className="eyebrow">IDEA IN, PRODUCT OUT</p>
            <h2>무엇을 만들어볼까요<span>?</span></h2>
            <p className="welcome-copy">만들고 싶은 것을 편하게 설명해 주세요.<br />homerun81이 첫 코드를 함께 시작합니다.</p>
            <div className="suggestions">{suggestions.map((item) => <button key={item} onClick={() => setPrompt(item)}>{item}<span>↗</span></button>)}</div>
          </div> : <div className="conversation">{messages.map((message, index) => <article className={`message ${message.role}`} key={`${index}-${message.role}`}><div className="message-avatar">{message.role === 'user' ? (session.user.email?.[0]?.toUpperCase() || '나') : <span className="mini-mark">h</span>}</div><div className="message-body"><div className="message-name">{message.role === 'user' ? '나' : 'homerun81'}</div><div className="message-content">{message.content}</div></div></article>)}{busy && <div className="message assistant"><div className="message-avatar"><span className="mini-mark">h</span></div><div className="message-body"><div className="message-name">homerun81</div><div className="typing"><i /><i /><i /></div></div></div>}<div ref={bottomRef} /></div>}
        </section>
        <div className="composer-wrap">
          {error && <div className="error-banner">{error}</div>}
          <div className="composer"><textarea ref={textareaRef} value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="만들고 싶은 것을 설명해 주세요..." rows={2} />
            <div className="composer-bottom"><div className="composer-tools"><label className="model-select-label" htmlFor="provider">AI 모델</label><select id="provider" value={provider} onChange={(event) => setProvider(event.target.value as Provider)}><option value="cloudflare">Cloudflare AI · 무료</option><option value="gemini">Gemini · API 키 필요</option></select><span className="keyboard-hint">Enter 전송 · Shift + Enter 줄바꿈</span></div><button className="send-button" disabled={!prompt.trim() || busy} onClick={() => void sendMessage()} aria-label="메시지 전송">↑</button></div>
          </div>
          <p className="disclaimer">AI 응답은 부정확할 수 있습니다. 코드를 사용하기 전에 검토해 주세요.</p>
        </div>
      </main>
    </div>
  );
}

function GoogleIcon() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/><path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#4CAF50" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 18l6.8-5.3Z"/><path fill="#1976D2" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.8 15l6.8 5.3C14.2 15.7 18.7 12.1 24 12.1Z"/></svg>;
}
