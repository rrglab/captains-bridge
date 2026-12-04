import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSkillFileStore } from './skill-file-store.mjs';
const source = '---\nname: invoice-reader\ndescription: Read invoices\n---\nRead invoices only.\n';
test('skill persists across store instances with tenant/agent isolation', async () => {
 const dir = await mkdtemp(join(tmpdir(), 'hermes-skills-'));
 try {
  const store = createSkillFileStore({ directory:dir });
  const saved = await store.save({ tenantId:'a', agentId:'one', source });
  const reopened = createSkillFileStore({ directory:dir });
  assert.equal((await reopened.load({tenantId:'a',agentId:'one',name:'invoice-reader'})).digest,saved.digest);
  assert.deepEqual((await reopened.list({tenantId:'a',agentId:'one'})).map(x=>x.name),['invoice-reader']);
  assert.equal((await reopened.list({tenantId:'b',agentId:'one'})).length,0);
  assert.equal(await reopened.load({tenantId:'b',agentId:'one',name:'invoice-reader'}),null);
  assert.equal(await reopened.load({tenantId:'a',agentId:'two',name:'invoice-reader'}),null);
  await assert.rejects(store.save({tenantId:'a',agentId:'one',source:source.replace('Read invoices only.', 'Write invoices.')}), /SKILL_VERSION_CONFLICT/);
 } finally { await rm(dir,{recursive:true,force:true}); }
});
