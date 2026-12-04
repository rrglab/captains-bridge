import { requirementsForSkill, resolveSkillTools } from './skill-toolshed.mjs';

// Project the existing Captain Quick Connect manifests into tenant-scoped Toolshed
// inventory. Caller must supply tenant/agent assignment; no implicit global access.
export function toolshedInventoryFromQuickConnect(connections, assignments, { tenantId, agentId } = {}) {
  if (!Array.isArray(connections) || !Array.isArray(assignments) || !tenantId || !agentId) throw new TypeError('Invalid Toolshed scope');
  return connections.flatMap(entry => {
    const manifest = entry?.manifest ?? entry;
    if (manifest?.kind !== 'captain.quick-connect.v1' || !Array.isArray(manifest.operations)) return [];
    const assigned = assignments.some(a => a?.toolId === manifest.id && a.tenantId === tenantId && a.agentId === agentId && a.enabled === true);
    if (!assigned) return [];
    return [{ id: manifest.id, operations: [...manifest.operations], tenantId, agentId, enabled: true, mode: manifest.mode, consequenceBoundary: manifest.consequenceBoundary }];
  });
}
export function planSkillQuickConnect(skill, connections, assignments, scope) {
  const inventory = toolshedInventoryFromQuickConnect(connections, assignments, scope);
  const resolution = resolveSkillTools(skill, inventory, scope);
  const declared = requirementsForSkill(skill);
  const effectRequirements = declared.filter(req => inventory.some(t => t.id === req.tool && t.operations.includes(req.operation) && t.mode === 'effect'));
  return Object.freeze({
    ...resolution,
    effectRequirements: Object.freeze(effectRequirements),
    requiresConsequenceBoundary: effectRequirements.length > 0,
    executionAuthorized: false,
  });
}
