export type Speaker = string;

export type StreamEvent =
  | { type: 'round_start'; round: number; title: string }
  | { type: 'turn_start'; speaker: Speaker }
  | { type: 'delta'; text: string }
  | { type: 'turn_end' }
  | { type: 'done' }
  | { type: 'error'; message: string };

export type CouncilRequest = { kind: 'council'; question: string };
export type ConsultRequest = { kind: 'consult'; mentorSlug: string; question: string };
export type StreamRequest = CouncilRequest | ConsultRequest;

export type MentorStream = (req: StreamRequest, signal: AbortSignal) => AsyncIterable<StreamEvent>;
