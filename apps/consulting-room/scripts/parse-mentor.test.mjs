import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { parseMentor } from './parse-mentor.mjs';

const dir = new URL('../../../skills/mentor-council/references/mentors/', import.meta.url).pathname;
const files = (await readdir(dir)).filter((f) => f.endsWith('.md') && !f.startsWith('_'));

for (const f of files) {
  test(`parses ${f}`, async () => {
    const m = parseMentor(await readFile(dir + f, 'utf8'));
    assert.equal(`${m.slug}.md`, f);
    assert.ok(m.handles, 'handles');
    assert.ok(m.excludes, 'excludes');
    assert.ok(m.diagnostics.length >= 3, 'diagnostics');
    assert.ok(m.diagnostics.every((d) => !d.question.includes('**')));
    assert.ok(m.frameworks.length >= 2, 'frameworks');
    assert.ok(m.frameworks.every((x) => x.use), 'framework use');
    assert.ok(m.sources.length >= 2, 'sources');
  });
}

test('rejects a pack without frontmatter', () => {
  assert.throws(() => parseMentor('# no meta'), /frontmatter/);
});
