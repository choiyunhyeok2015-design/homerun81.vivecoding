import { useEffect, useRef, useState } from 'react';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type Provider = 'cloudflare' | 'gemini';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const suggestions = [
  '할 일 관리 웹앱을 만들어줘',
  '랜딩 페이지의 히어로 섹션을 작성해줘',
  '이 코드를 더 읽기 쉽게 리팩터링해줘',
];

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [provider, setProvider] = useState<Provider>('cloudflare');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages, busy]);

  async function sendMessage(text = prompt) {
    const content = text.trim();
    if (!content || busy) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setPrompt('');
    setError('');
    setBusy(true);
    try {
      const response = await fetch(`${apiBaseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand-lockup" href="/" aria-label="homerun81 홈"><span className="brand-mark">h</span><span>homerun<span className="brand-number">81</span></span></a>
        <button className="new-chat" onClick={() => { setMessages([]); setError(''); }}><span>＋</span> 새 작업 시작</button>
        <div className="sidebar-caption">작업 공간</div>
        <div className="sidebar-item active"><span className="sidebar-icon">◈</span> AI 바이브코딩</div>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-dot" /><div><strong>AI 작업실</strong><small>Cloudflare Workers AI</small></div></div>
          <div className="profile-row"><div className="avatar">h</div><div className="profile-text"><strong>로그인 없이 사용</strong><small>대화는 이 브라우저에서만 유지됩니다</small></div></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar"><div className="breadcrumb">작업실 <span>/</span> <strong>새 프로젝트</strong></div><div className="topbar-right"><span className="status-dot" /> AI 작업 준비됨</div></header>
        <section className={`workspace ${messages.length ? 'has-messages' : ''}`}>
          {messages.length === 0 ? <div className="welcome-block">
            <div className="sparkle">✳</div><p className="eyebrow">IDEA IN, PRODUCT OUT</p>
            <h2>무엇을 만들어볼까요<span>?</span></h2>
            <p className="welcome-copy">만들고 싶은 것을 편하게 설명해 주세요.<br />homerun81이 첫 코드를 함께 시작합니다.</p>
            <div className="suggestions">{suggestions.map((item) => <button key={item} onClick={() => setPrompt(item)}>{item}<span>↗</span></button>)}</div>
          </div> : <div className="conversation">{messages.map((message, index) => <article className={`message ${message.role}`} key={`${index}-${message.role}`}><div className="message-avatar">{message.role === 'user' ? '나' : <span className="mini-mark">h</span>}</div><div className="message-body"><div className="message-name">{message.role === 'user' ? '나' : 'homerun81'}</div><div className="message-content">{message.content}</div></div></article>)}{busy && <div className="message assistant"><div className="message-avatar"><span className="mini-mark">h</span></div><div className="message-body"><div className="message-name">homerun81</div><div className="typing"><i /><i /><i /></div></div></div>}<div ref={bottomRef} /></div>}
        </section>
        <div className="composer-wrap">
          {error && <div className="error-banner">{error}</div>}
          <div className="composer"><textarea ref={textareaRef} value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="만들고 싶은 것을 설명해 주세요..." rows={2} />
            <div className="composer-bottom"><div className="composer-tools"><label className="model-select-label" htmlFor="provider">AI 모델</label><select id="provider" value={provider} onChange={(event) => setProvider(event.target.value as Provider)}><option value="cloudflare">Cloudflare AI · 무료</option><option value="gemini">Gemini · API 키 필요</option></select><span className="keyboard-hint">Enter 전송 · Shift + Enter 줄바꿈</span></div><button className="send-button" disabled={!prompt.trim() || busy} onClick={() => void sendMessage()} aria-label="메시지 전송">↑</button></div>
          </div>
          <p className="disclaimer">로그인 없이 사용합니다. 대화는 현재 브라우저를 닫으면 사라질 수 있습니다.</p>
        </div>
      </main>
    </div>
  );
}
