import { useState } from 'react';

type Props = { busy: boolean; placeholder: string; preset?: string; onSend: (q: string) => void; onStop: () => void };

export function Composer({ busy, placeholder, preset, onSend, onStop }: Props) {
  const [text, setText] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    onSend(q);
    setText('');
  };
  return (
    <form className="composer" onSubmit={submit}>
      {preset && !text && !busy && (
        <button type="button" className="preset" onClick={() => setText(preset)}>
          用示範問題
        </button>
      )}
      <div className="composer-row">
        <textarea
          id="question"
          value={text}
          rows={2}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
        />
        {busy ? (
          <button type="button" className="btn btn-stop" onClick={onStop}>停止</button>
        ) : (
          <button type="submit" className="btn" disabled={!text.trim()}>送出</button>
        )}
      </div>
    </form>
  );
}
