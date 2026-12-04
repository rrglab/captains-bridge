import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSkill, SkillRegistry } from './skill-registry.mjs';
const sample = '---\nname: invoice-audit\ndescription: Find missing invoices and billing anomalies\n---\n# Instructions\nInspect invoices; never send payments.\n';
test('parses Anthropic-compatible minimal SKILL.md', () => { const s = parseSkill(sample); assert.equal(s.name, 'invoice-audit'); assert.equal(s.digest.length, 64); });
test('rejects malformed or unsafe metadata', () => { for (const s of ['hello', sample.replace('invoice-audit', '../escape'), sample.replace('description:', 'name:')]) assert.throws(() => parseSkill(s)); });
test('registry deduplicates and rejects conflicting versions', () => { const r = new SkillRegistry(); r.register(sample); r.register(sample); assert.equal(r.list().length, 1); assert.throws(() => r.register(sample.replace('missing invoices','late invoices'))); });
test('selection ranks matching skills and does not execute content', () => { const r = new SkillRegistry(); r.register(sample); assert.equal(r.select('invoice audit')[0].name, 'invoice-audit'); assert.equal(r.select('weather').length, 0); });
