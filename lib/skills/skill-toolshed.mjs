// Toolshed binding is descriptive. It never grants execution authority.
const IDENTIFIER = /^[a-z0-9][a-z0-9._-]{0,127}$/;
function normalizeRequirement(value) {
  if (typeof value !== 'string') throw new TypeError('Invalid Toolshed requirement');
  const [tool, operation, extra] = value.split(':');
  if (extra !== undefined || !IDENTIFIER.test(tool || '') || !IDENTIFIER.test(operation || '')) throw new Error('Expected tool:operation');
  return Object.freeze({ tool, operation });
}
export function requirementsForSkill(skill) {
  if (!skill || typeof skill !== 'object') throw new TypeError('Invalid skill');
  const raw = skill.metadata?.['toolshed-requires'];
  if (raw === undefined || raw === '') return [];
  // A deliberately restricted metadata extension: comma-separated tool:operation pairs.
  if (typeof raw !== 'string') throw new TypeError('Invalid Toolshed requirements');
  return Object.freeze([...new Set(raw.split(',').map(x => x.trim()))].map(normalizeRequirement));
}
export function resolveSkillTools(skill, tools, { tenantId, agentId } = {}) {
  if (!tenantId || !agentId || !Array.isArray(tools)) throw new Error('Missing tenant/agent scope or tools');
  const requirements = requirementsForSkill(skill);
  const bindings = [];
  const missing = [];
  for (const requirement of requirements) {
    const found = tools.find(tool => tool?.id === requirement.tool && tool?.tenantId === tenantId && tool?.agentId === agentId && Array.isArray(tool.operations) && tool.operations.includes(requirement.operation) && tool.enabled === true);
    if (!found) missing.push(requirement);
    else bindings.push(Object.freeze({ toolId: found.id, operation: requirement.operation }));
  }
  return Object.freeze({ ready: missing.length === 0, bindings: Object.freeze(bindings), missing: Object.freeze(missing), executionAuthorized: false });
}
