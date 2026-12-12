import { bySlug } from '../data/roster';
import { demoCouncil } from '../data/demo-council';
import type { MentorStream, StreamEvent } from './types';

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

async function* typeOut(text: string, signal: AbortSignal, speed: number): AsyncGenerator<StreamEvent> {
  for (let i = 0; i < text.length; i += 3) {
    await wait(speed, signal);
    yield { type: 'delta', text: text.slice(i, i + 3) };
  }
}

export function consultDemoText(slug: string) {
  const m = bySlug(slug);
  if (!m) return '找不到這位導師。';
  const qs = m.diagnostics.slice(0, 3).map((d, i) => `${i + 1}. ${d.question}`).join('\n');
  return `這是示範回覆，下一階段才會接上真的導師。\n\n我是${m.name}，負責${m.domain}。回答之前，我會先確認這幾件事：\n${qs}\n\n另外提醒，以下不在我的範圍：${m.excludes}`;
}

export function createReplayStream(speed = 28): MentorStream {
  return async function* (req, signal) {
    if (req.kind === 'consult') {
      yield { type: 'turn_start', speaker: req.mentorSlug };
      await wait(700, signal);
      yield* typeOut(consultDemoText(req.mentorSlug), signal, speed);
      yield { type: 'turn_end' };
      yield { type: 'done' };
      return;
    }
    for (const turn of demoCouncil) {
      if (turn.round) yield { type: 'round_start', round: turn.round.n, title: turn.round.title };
      yield { type: 'turn_start', speaker: turn.speaker };
      await wait(700, signal);
      yield* typeOut(turn.text, signal, speed);
      yield { type: 'turn_end' };
    }
    yield { type: 'done' };
  };
}
