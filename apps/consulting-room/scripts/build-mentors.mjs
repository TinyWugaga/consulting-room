import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseMentor } from './parse-mentor.mjs';

const dir = new URL('../../../skills/mentor-council/references/mentors/', import.meta.url).pathname;
const files = (await readdir(dir)).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort();
const mentors = [];
for (const f of files) mentors.push(parseMentor(await readFile(join(dir, f), 'utf8')));
const out = new URL('../src/data/mentors.json', import.meta.url).pathname;
await writeFile(out, JSON.stringify(mentors, null, 2) + '\n');
console.log(`mentors.json: ${mentors.map((m) => m.slug).join(', ')}`);
