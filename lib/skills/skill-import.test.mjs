import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { importSkillDirectory } from './skill-import.mjs';
import { SkillRegistry } from './skill-registry.mjs';

test('imports a skill directory without running scripts', async () => {
 const root = await mkdtemp(join(tmpdir(), 'skill-test-'));
 try {
  const dir = join(root, 'invoice-audit');
  await mkdir(dir);
  await writeFile(join(dir, 'SKILL.md'), '---\nname: invoice-audit\ndescription: Audit invoices\n---\nAudit invoices only.\n');
  await writeFile(join(dir, 'run.sh'), 'exit 42\n');
  const registry = new SkillRegistry();
  const skill = await importSkillDirectory(dir, { root, registry });
  assert.equal(skill.name, 'invoice-audit');
  assert.equal(registry.list().length, 1);
  await assert.rejects(importSkillDirectory(root, { root }), /ENOENT/);
  const outside = await mkdtemp(join(tmpdir(), 'outside-skill-'));
  try {
   await symlink(outside, join(root, 'escape'));
   await assert.rejects(importSkillDirectory(join(root, 'escape'), { root }), /escape/);
  } finally { await rm(outside, { recursive: true, force: true }); }
 } finally { await rm(root, { recursive: true, force: true }); }
});
