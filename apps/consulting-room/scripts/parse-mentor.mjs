const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/`(.+?)`/g, '$1').trim();

function frontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error('missing frontmatter');
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: src.slice(m[0].length) };
}

function sections(body, level) {
  const marker = '#'.repeat(level) + ' ';
  const out = {};
  let name = null;
  for (const line of body.split('\n')) {
    if (line.startsWith(marker)) {
      name = line.slice(marker.length).trim();
      out[name] = [];
    } else if (name) out[name].push(line);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join('\n').trim()]));
}

const items = (text = '') =>
  text.split('\n').filter((l) => /^(\d+\.|-)\s/.test(l)).map((l) => l.replace(/^(\d+\.|-)\s+/, ''));

const field = (text, label) => {
  const line = text.split('\n').find((l) => l.startsWith(`- ${label}：`) || l.startsWith(`${label}：`));
  return line ? plain(line.replace(/^-\s*/, '').slice(label.length + 1)) : '';
};

export function parseMentor(src) {
  const { meta, body } = frontmatter(src);
  for (const key of ['slug', 'domain', 'covers', 'last_verified']) {
    if (!meta[key]) throw new Error(`frontmatter missing ${key}`);
  }
  const s = sections(body, 2);
  const scope = s['涵蓋範圍'] ?? '';
  const diagnostics = items(s['診斷問題']).map((l) => {
    const m = l.match(/^\*\*(.+?)\*\*\s*(.*)$/);
    return m ? { question: plain(m[1]), why: plain(m[2]) } : { question: plain(l), why: '' };
  });
  const frameworks = Object.entries(sections(s['核心框架'] ?? '', 3)).map(([name, text]) => ({
    name: plain(name),
    use: field(text, '用途'),
    notFor: field(text, '不適用'),
  }));
  return {
    slug: meta.slug,
    domain: meta.domain,
    covers: meta.covers,
    version: Number(meta.version ?? 1),
    lastVerified: meta.last_verified,
    reviewEvery: meta.review_every ?? '',
    handles: field(scope, '處理'),
    excludes: field(scope, '不處理'),
    diagnostics,
    frameworks,
    benchmarks: items(s['判斷基準']).map(plain),
    failureModes: items(s['常見失敗模式']).map(plain),
    sources: items(s['可靠來源']).map(plain),
    knowledge: body.trim(),
  };
}
