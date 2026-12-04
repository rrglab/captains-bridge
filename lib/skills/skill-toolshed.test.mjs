import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSkill } from './skill-registry.mjs';
import { requirementsForSkill, resolveSkillTools } from './skill-toolshed.mjs';
const skill = parseSkill('---\nname: billing-audit\ndescription: Inspect billing\ntoolshed-requires: invoices:read, ledger:compare\n---\nInspect only.\n');
test('extracts declared Toolshed requirements', () => assert.deepEqual(requirementsForSkill(skill).map(x => x.tool), ['invoices', 'ledger']));
test('fails closed when tenant or agent cannot access tools', () => {
 const tools = [{ id:'invoices', tenantId:'tenant-a', agentId:'agent-a', operations:['read'], enabled:true }, { id:'ledger', tenantId:'tenant-b', agentId:'agent-a', operations:['compare'], enabled:true }];
 const result = resolveSkillTools(skill, tools, { tenantId:'tenant-a', agentId:'agent-a' });
 assert.equal(result.ready,false);
 assert.equal(result.missing[0].tool,'ledger');
 assert.equal(result.executionAuthorized,false);
});
test('returns descriptive bindings without granting authority', () => {
 const tools = ['invoices:read','ledger:compare'].map(x => ({ id:x.split(':')[0], operations:[x.split(':')[1]], tenantId:'a', agentId:'b', enabled:true }));
 const result = resolveSkillTools(skill,tools,{tenantId:'a',agentId:'b'});
 assert.equal(result.ready,true);
 assert.equal(result.executionAuthorized,false);
});
test('rejects malformed requirement declarations', () => {
 const bad = parseSkill('---\nname: bad-skill\ndescription: Bad binding\ntoolshed-requires: invoices:read:execute\n---\nNoop\n');
 assert.throws(() => requirementsForSkill(bad));
});
