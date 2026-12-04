import { createHash } from 'node:crypto';

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BYTES = 256 * 1024;

export function parseSkill(source, { origin = 'local' } = {}) {
  if (typeof source !== 'string' || Buffer.byteLength(source, 'utf8') > MAX_BYTES) throw new TypeError('Invalid skill source');
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error('SKILL.md requires YAML frontmatter');
  const metadata = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const field = /^([a-z][a-z0-9_-]*):\s*(.*?)\s*$/.exec(line);
    if (!field) throw new Error('Unsupported frontmatter syntax');
    const [, key, raw] = field;
    if (Object.hasOwn(metadata, key)) throw new Error(`Duplicate field: ${key}`);
    if (raw.startsWith('|') || raw.startsWith('>') || raw.startsWith('[') || raw.startsWith('{')) throw new Error('Complex YAML not supported');
    metadata[key] = raw.replace(/^(['"])(.*)\1$/, '$2');
  }
  if (!NAME.test(metadata.name || '') || metadata.name.length > 64) throw new Error('Invalid skill name');
  if (!metadata.description || metadata.description.length > 1024) throw new Error('Invalid skill description');
  if (!match[2].trim()) throw new Error('Empty skill instructions');
  return Object.freeze({ name: metadata.name, description: metadata.description, instructions: match[2], origin, digest: createHash('sha256').update(source).digest('hex'), metadata: Object.freeze(metadata) });
}

export class SkillRegistry {
  #skills = new Map();
  register(source, options = {}) {
    const skill = parseSkill(source, options);
    const existing = this.#skills.get(skill.name);
    if (existing && existing.digest !== skill.digest) throw new Error(`Skill conflict: ${skill.name}`);
    this.#skills.set(skill.name, skill);
    return skill;
  }
  get(name) { return this.#skills.get(name) ?? null; }
  list() { return [...this.#skills.values()].map(({ name, description, origin, digest }) => ({ name, description, origin, digest })); }
  select(query, { limit = 5 } = {}) {
    if (typeof query !== 'string' || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new TypeError('Invalid search');
    const terms = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])];
    return [...this.#skills.values()].map(skill => ({ skill, score: terms.reduce((score, term) => score + (skill.name.includes(term) ? 3 : 0) + (skill.description.toLowerCase().includes(term) ? 1 : 0), 0) })).filter(x => x.score > 0).sort((a,b) => b.score-a.score || a.skill.name.localeCompare(b.skill.name)).slice(0,limit).map(x => x.skill);
  }
}
