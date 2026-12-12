import type { RosterMentor } from '../data/roster';
import { Avatar } from './Avatar';

export function MentorPanel({ mentor, onClose }: { mentor: RosterMentor; onClose: () => void }) {
  const style = { '--accent': mentor.accent } as React.CSSProperties;
  return (
    <aside className="panel" style={style} aria-label={`${mentor.name}介紹`}>
      <header className="panel-head">
        <button className="icon-btn" onClick={onClose} aria-label="關閉資訊面板">×</button>
        <Avatar mentor={mentor} size={112} />
        <h2>{mentor.name}</h2>
        <p className="domain">{mentor.domain}</p>
        <p>{mentor.covers}</p>
      </header>
      <div className="panel-body">
        <section>
          <h3>負責</h3>
          <p>{mentor.handles}</p>
          <h3>不負責</h3>
          <p className="muted">{mentor.excludes}</p>
        </section>
        <section>
          <h3>我會先問</h3>
          <ol className="qs">
            {mentor.diagnostics.map((d) => (
              <li key={d.question}>
                <strong>{d.question}</strong>
                {d.why && <span>{d.why}</span>}
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h3>核心框架</h3>
          <ul className="fw">
            {mentor.frameworks.map((f) => (
              <li key={f.name}>
                <strong>{f.name}</strong>
                <span>{f.use}</span>
                {f.notFor && <span className="muted">不適用：{f.notFor}</span>}
              </li>
            ))}
          </ul>
        </section>
        <details>
          <summary>判斷基準（{mentor.benchmarks.length}）</summary>
          <ul>{mentor.benchmarks.map((b) => <li key={b}>{b}</li>)}</ul>
        </details>
        <details>
          <summary>常見失敗模式（{mentor.failureModes.length}）</summary>
          <ul>{mentor.failureModes.map((b) => <li key={b}>{b}</li>)}</ul>
        </details>
        <details>
          <summary>可靠來源（{mentor.sources.length}）</summary>
          <ul>{mentor.sources.map((b) => <li key={b}>{b}</li>)}</ul>
        </details>
        <p className="meta">
          知識包 v{mentor.version}・最後查證 {mentor.lastVerified}
          {mentor.reviewEvery && `・每 ${mentor.reviewEvery.replace('d', ' 天')}複查`}
        </p>
      </div>
    </aside>
  );
}
