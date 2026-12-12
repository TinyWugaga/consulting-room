import { useEffect, useMemo, useState } from 'react';
import { bySlug, roster } from './data/roster';
import { demoQuestion } from './data/demo-council';
import { createReplayStream } from './stream/replay';
import { useThreads } from './stream/useThreads';
import { Avatar } from './components/Avatar';
import { Thread } from './components/Thread';
import { Composer } from './components/Composer';
import { MentorPanel } from './components/MentorPanel';

const COUNCIL = 'council';
const readRoom = () => {
  const h = location.hash.slice(1);
  return h.startsWith('room-') && bySlug(h.slice(5)) ? h : COUNCIL;
};

export function App() {
  const stream = useMemo(() => createReplayStream(), []);
  const { threads, busy, send, stop } = useThreads(stream);
  const [room, setRoom] = useState(readRoom);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setRoom(readRoom());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const go = (r: string) => {
    location.hash = r;
    setRoom(r);
    if (r === COUNCIL) setPanelOpen(false);
  };

  const mentor = room === COUNCIL ? undefined : bySlug(room.slice(5));
  const items = threads[room] ?? [];

  return (
    <div className={`app ${panelOpen && mentor ? 'with-panel' : ''}`}>
      <nav className="rooms" aria-label="諮詢室">
        <h1>導師諮詢室</h1>
        <button className={`room ${room === COUNCIL ? 'on' : ''}`} onClick={() => go(COUNCIL)}>
          <span className="council-mark" aria-hidden>
            {roster.slice(0, 3).map((m) => <Avatar key={m.slug} mentor={m} size={22} />)}
          </span>
          <span className="room-name">導師會議室</span>
        </button>
        <p className="rooms-label">專屬諮詢室</p>
        {roster.map((m) => (
          <button key={m.slug} className={`room ${room === `room-${m.slug}` ? 'on' : ''}`} onClick={() => go(`room-${m.slug}`)}>
            <Avatar mentor={m} size={36} />
            <span className="room-name">{m.name}</span>
          </button>
        ))}
      </nav>

      <main className="chat">
        <header className="chat-head" style={{ '--accent': mentor?.accent } as React.CSSProperties}>
          {mentor ? (
            <>
              <Avatar mentor={mentor} size={36} />
              <div className="chat-title">
                <h2>{mentor.name}</h2>
                <p>{mentor.covers}</p>
              </div>
              <button className="btn btn-ghost" onClick={() => setPanelOpen((v) => !v)} aria-expanded={panelOpen}>
                導師介紹
              </button>
            </>
          ) : (
            <div className="chat-title">
              <h2>導師會議室</h2>
              <p>導師們依照四輪會議流程討論你的問題：定義議題、獨立分析、交叉質詢、整合裁決。</p>
            </div>
          )}
        </header>

        <Thread
          items={items}
          empty={
            mentor ? (
              <div className="intro">
                <Avatar mentor={mentor} size={120} />
                <p>直接問{mentor.name}。想先了解這位導師，點右上角「導師介紹」。</p>
              </div>
            ) : (
              <div className="intro">
                <div className="intro-row">{roster.map((m) => <Avatar key={m.slug} mentor={m} size={72} />)}</div>
                <p>丟一個跨領域的問題，導師們會在這裡討論給你看。</p>
              </div>
            )
          }
        />

        <p className="demo-line">目前是示範模式：回覆是預先寫好的內容，以模擬串流播放。</p>
        <Composer
          key={room}
          busy={!!busy[room]}
          preset={mentor ? undefined : demoQuestion}
          placeholder={mentor ? `問${mentor.name}…` : '描述你的問題，導師們會一起討論…'}
          onSend={(q) =>
            send(room, mentor ? { kind: 'consult', mentorSlug: mentor.slug, question: q } : { kind: 'council', question: q })
          }
          onStop={() => stop(room)}
        />
      </main>

      {mentor && panelOpen && <MentorPanel mentor={mentor} onClose={() => setPanelOpen(false)} />}
    </div>
  );
}
