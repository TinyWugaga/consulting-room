import { useEffect, useRef } from 'react';
import { bySlug } from '../data/roster';
import type { Item } from '../stream/useThreads';
import { Avatar } from './Avatar';

const ROUND = ['第 0 輪', '第 1 輪', '第 2 輪', '第 3 輪'];

export function Thread({ items, empty }: { items: Item[]; empty: React.ReactNode }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [items]);

  if (items.length === 0) return <div className="thread thread-empty">{empty}</div>;

  return (
    <div className="thread" aria-live="polite">
      {items.map((it) => {
        if (it.kind === 'round')
          return (
            <div key={it.id} className="round">
              <span>{ROUND[it.round] ?? `第 ${it.round} 輪`}・{it.title}</span>
            </div>
          );
        if (it.kind === 'note') return <p key={it.id} className="note">{it.text}</p>;
        if (it.speaker === 'user')
          return (
            <div key={it.id} className="msg msg-user">
              <p className="bubble">{it.text}</p>
            </div>
          );
        const m = bySlug(it.speaker);
        const style = { '--accent': m?.accent ?? '#8a817a' } as React.CSSProperties;
        return (
          <div key={it.id} className="msg" style={style}>
            <Avatar mentor={m} size={40} />
            <div className="msg-body">
              <span className="who">{m ? m.name : '主持人'}</span>
              <p className="bubble">
                {it.text || (it.streaming && <span className="typing" aria-label="輸入中"><i /><i /><i /></span>)}
                {it.text && it.streaming && <span className="caret" />}
              </p>
            </div>
          </div>
        );
      })}
      <div ref={end} />
    </div>
  );
}
