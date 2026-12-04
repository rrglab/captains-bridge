import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createSkillAssignmentStore} from './skill-assignment-store.mjs';
test('durable assignments require exact tenant and agent and survive restart',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'skill-assign-'));
 try {
  const store=createSkillAssignmentStore({directory:dir});
  await store.assign({tenantId:'a',agentId:'one',toolId:'invoices'});
  const next=createSkillAssignmentStore({directory:dir});
  assert.equal((await next.resolve({tenantId:'a',agentId:'one',toolIds:['invoices']})).length,1);
  assert.equal((await next.resolve({tenantId:'b',agentId:'one',toolIds:['invoices']})).length,0);
  assert.equal((await next.resolve({tenantId:'a',agentId:'two',toolIds:['invoices']})).length,0);
  await assert.rejects(next.assign({tenantId:'../escape',agentId:'one',toolId:'invoices'}),/INVALID_SCOPE_ID/);
 } finally {await rm(dir,{recursive:true,force:true});}
});
