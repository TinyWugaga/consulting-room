{
  const M = window.MENTORS, md = window.md, esc = window.esc;
  const $list = document.getElementById('list'), $main = document.getElementById('main');
  const ROUNDS = [
    [0, '議題'], [1, '獨立分析'], [2, '交叉質詢'], [3, '整合裁決']
  ];
  const KIND = { topic: '定義議題', analysis: '獨立分析', challenge: '質詢', response: '回應', verdict: '整合裁決', note: '主持' };
  const STATUS = { discussing: '討論中', waiting: '等你回覆', concluded: '已有結論' };
  const MODE = { council: '導師會議', single: '單一導師', light: '輕量諮詢' };
  let index = [], current = null, timer = 0;

  const look = (slug, s) => {
    const m = s?.mentors?.find(x => x.slug === slug) || {};
    const base = M[slug] || {};
    return { slug, name: m.name || base.name || slug, avatar: base.avatar, accent: base.accent || '#8a7d72', temporary: !!m.temporary };
  };
  const avatar = (l, size) => l.avatar
    ? `<img class="av" style="--a:${l.accent};width:${size}px;height:${size}px" src="${esc(l.avatar)}" alt="">`
    : `<span class="av av-text" style="--a:${l.accent};width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px" aria-hidden="true">${esc(l.name.slice(0, 1))}</span>`;
  const when = iso => {
    if (!iso) return '';
    const d = new Date(iso), diff = (Date.now() - d) / 6e4;
    if (diff < 1) return '剛剛';
    if (diff < 60) return `${Math.floor(diff)} 分鐘前`;
    if (diff < 1440) return `${Math.floor(diff / 60)} 小時前`;
    return d.toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' });
  };
  const get = async p => {
    const r = await fetch(p, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${p} ${r.status}`);
    return r.json();
  };

  const renderList = () => {
    const id = current?.id;
    $list.innerHTML = index.length ? index.map(s => `
      <a class="room${s.id === id ? ' on' : ''}" href="#${esc(s.id)}">
        <span class="stack-av">${s.mentors.slice(0, 4).map(m => avatar(look(m.slug ?? m, s), 26)).join('')}</span>
        <span class="room-text">
          <span class="room-q">${esc(s.question)}</span>
          <span class="room-meta"><span class="pill ${esc(s.status)}">${STATUS[s.status] || esc(s.status)}</span>${s.sample ? '<span class="pill sample">範例</span>' : ''}<span>${when(s.updatedAt)}</span></span>
        </span>
      </a>`).join('') : '<p class="empty small">還沒有諮詢紀錄。</p>';
  };

  const steps = s => {
    const done = new Set(s.turns.map(t => t.round));
    const top = Math.max(-1, ...done);
    const items = s.mode === 'council' ? ROUNDS : [[1, '診斷與建議']];
    return `<ol class="steps">${items.map(([r, label]) => {
      const st = s.status === 'concluded' || r < top ? 'done' : r === top ? 'now' : '';
      return `<li class="${st}">${label}</li>`;
    }).join('')}<li class="${s.status === 'concluded' ? 'done' : ''}">結論</li></ol>`;
  };

  const turnCard = (t, s, last) => {
    const l = look(t.mentor, s), to = t.to ? look(t.to, s) : null;
    return `<article class="turn" style="--a:${l.accent}">
      ${avatar(l, 48)}
      <div class="turn-body">
        <header><strong>${esc(l.name)}</strong>${l.temporary ? '<span class="pill temp">臨時導師</span>' : ''}<span class="kind">${KIND[t.kind] || esc(t.kind)}${to ? ` → ${esc(to.name)}` : ''}</span>${last && s.status === 'discussing' ? '<span class="live">剛發言</span>' : ''}</header>
        <h3>${esc(t.title)}</h3>
        <div class="md">${md(t.body)}</div>
      </div>
    </article>`;
  };

  const renderSession = s => {
    const speaking = s.status === 'discussing' ? s.turns.at(-1)?.mentor : null;
    const rounds = [...new Set(s.turns.map(t => t.round))].sort((a, b) => a - b);
    const label = r => (ROUNDS.find(x => x[0] === r) || [r, `第 ${r} 輪`])[1];
    const lastTurn = s.turns.at(-1);
    $main.innerHTML = `
      <header class="head">
        <div class="head-meta"><span class="pill ${esc(s.status)}">${STATUS[s.status] || esc(s.status)}</span><span>${MODE[s.mode] || ''}</span><span>${new Date(s.createdAt).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short' })}</span>${s.sample ? '<span class="pill sample">範例資料</span>' : ''}${s.threadUrl ? `<a href="${esc(s.threadUrl)}" target="_blank" rel="noopener">到討論串</a>` : ''}</div>
        <h2>${esc(s.question)}</h2>
        <ul class="council">${s.mentors.map(m => {
          const l = look(m.slug, s);
          return `<li class="${m.slug === speaking ? 'speaking' : ''}" style="--a:${l.accent}">${avatar(l, 64)}<span>${esc(l.name)}${l.temporary ? '<small>臨時</small>' : ''}</span></li>`;
        }).join('')}</ul>
        ${steps(s)}
        ${s.status === 'waiting' && s.statusNote ? `<p class="waiting-note">${esc(s.statusNote)}</p>` : ''}
      </header>
      ${s.conclusion ? `<section class="verdict"><p class="verdict-label">結論</p><p class="verdict-sum">${esc(s.conclusion.summary)}</p><div class="md">${md(s.conclusion.body)}</div></section>` : ''}
      <section class="log">
        ${rounds.map(r => `<h3 class="round"><span>${esc(label(r))}</span></h3>${s.turns.filter(t => t.round === r).map(t => turnCard(t, s, t === lastTurn)).join('')}`).join('')}
        ${s.status === 'discussing' ? `<p class="typing"><span></span><span></span><span></span>導師討論中，畫面會自動更新</p>` : ''}
      </section>`;
  };

  const show = async () => {
    const id = decodeURIComponent(location.hash.slice(1)) || index[0]?.id;
    if (!id) { current = null; renderList(); $main.innerHTML = '<p class="empty">還沒有諮詢紀錄。在專案對話提出問題，導師開會後會出現在這裡。</p>'; return; }
    try {
      current = await get(`sessions/${encodeURIComponent(id)}.json`);
      renderList();
      renderSession(current);
    } catch (e) {
      current = null; renderList();
      $main.innerHTML = `<p class="empty">找不到這場諮詢（${esc(id)}）。</p>`;
    }
  };

  const refresh = async () => {
    try { index = await get('index.json'); } catch { index = []; }
    await show();
    clearTimeout(timer);
    if (index.some(s => s.status === 'discussing')) timer = setTimeout(refresh, 20000);
  };

  addEventListener('hashchange', () => { show(); $main.focus({ preventScroll: true }); $main.scrollTo?.(0, 0); });
  refresh();
}
