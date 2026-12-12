import { useCallback, useRef, useState } from 'react';
import type { MentorStream, StreamRequest } from './types';

export type Item =
  | { kind: 'round'; id: string; round: number; title: string }
  | { kind: 'msg'; id: string; speaker: string; text: string; streaming: boolean }
  | { kind: 'note'; id: string; text: string };

let seq = 0;
const nextId = () => `i${++seq}`;

export function useThreads(stream: MentorStream) {
  const [threads, setThreads] = useState<Record<string, Item[]>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const controllers = useRef<Record<string, AbortController>>({});

  const update = useCallback((room: string, fn: (items: Item[]) => Item[]) => {
    setThreads((t) => ({ ...t, [room]: fn(t[room] ?? []) }));
  }, []);

  const finishStreaming = (items: Item[]) =>
    items.map((it) => (it.kind === 'msg' && it.streaming ? { ...it, streaming: false } : it));

  const send = useCallback(
    async (room: string, req: StreamRequest) => {
      controllers.current[room]?.abort();
      const ctrl = new AbortController();
      controllers.current[room] = ctrl;
      setBusy((b) => ({ ...b, [room]: true }));
      update(room, (items) => [...items, { kind: 'msg', id: nextId(), speaker: 'user', text: req.question, streaming: false }]);
      try {
        for await (const ev of stream(req, ctrl.signal)) {
          if (ev.type === 'round_start') {
            update(room, (items) => [...items, { kind: 'round', id: nextId(), round: ev.round, title: ev.title }]);
          } else if (ev.type === 'turn_start') {
            update(room, (items) => [...items, { kind: 'msg', id: nextId(), speaker: ev.speaker, text: '', streaming: true }]);
          } else if (ev.type === 'delta') {
            update(room, (items) => {
              const last = items[items.length - 1];
              if (last?.kind !== 'msg' || !last.streaming) return items;
              return [...items.slice(0, -1), { ...last, text: last.text + ev.text }];
            });
          } else if (ev.type === 'turn_end') {
            update(room, finishStreaming);
          } else if (ev.type === 'error') {
            update(room, (items) => [...finishStreaming(items), { kind: 'note', id: nextId(), text: ev.message }]);
          }
        }
      } catch (err) {
        if (!ctrl.signal.aborted) {
          update(room, (items) => [...finishStreaming(items), { kind: 'note', id: nextId(), text: `發生錯誤：${String(err)}` }]);
        }
      } finally {
        if (controllers.current[room] === ctrl) {
          delete controllers.current[room];
          setBusy((b) => ({ ...b, [room]: false }));
        }
      }
    },
    [stream, update],
  );

  const stop = useCallback(
    (room: string) => {
      const ctrl = controllers.current[room];
      if (!ctrl) return;
      ctrl.abort();
      delete controllers.current[room];
      setBusy((b) => ({ ...b, [room]: false }));
      update(room, (items) => [...finishStreaming(items), { kind: 'note', id: nextId(), text: '已中斷' }]);
    },
    [update],
  );

  return { threads, busy, send, stop };
}
