import type { RosterMentor } from '../data/roster';

export function Avatar({ mentor, size = 40 }: { mentor?: RosterMentor; size?: number }) {
  const style = { width: size, height: size, '--accent': mentor?.accent ?? '#8a817a' } as React.CSSProperties;
  if (mentor?.avatar) return <img className="avatar" src={mentor.avatar} alt="" style={style} />;
  return (
    <span className="avatar avatar-text" style={style} aria-hidden>
      {mentor ? mentor.domain.slice(0, 1) : '主'}
    </span>
  );
}
