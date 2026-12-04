import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSkill } from './skill-registry.mjs';
import { planSkillQuickConnect } from './skill-quick-connect.mjs';
const skill = parseSkill('---\nname: invoice-reader\ndescription: Read invoices\ntoolshed-requires: invoices:read\n---\nRead invoices.\n');
const connections = [{ manifest:{ kind:'captain.quick-connect.v1', id:'invoices', operations:['read'], mode:'read-only', consequenceBoundary:'HEIMEL' }}];
test('binds an explicitly assigned Captain Quick Connect capability', () => {
 const plan = planSkillQuickConnect(skill, connections, [{toolId:'invoices',tenantId:'t',agentId:'a',enabled:true}], {tenantId:'t',agentId:'a'});
 assert.equal(plan.ready,true); assert.equal(plan.executionAuthorized,false);
});
test('does not expose another tenant assignment', () => {
 const plan = planSkillQuickConnect(skill, connections, [{toolId:'invoices',tenantId:'other',agentId:'a',enabled:true}], {tenantId:'t',agentId:'a'});
 assert.equal(plan.ready,false);
});
test('marks effect tools as requiring consequence boundary', () => {
 const effect = [{manifest:{...connections[0].manifest,mode:'effect'}}];
 const plan = planSkillQuickConnect(skill,effect,[{toolId:'invoices',tenantId:'t',agentId:'a',enabled:true}],{tenantId:'t',agentId:'a'});
 assert.equal(plan.requiresConsequenceBoundary,true); assert.equal(plan.executionAuthorized,false);
});
