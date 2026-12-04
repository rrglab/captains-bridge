// Read-only, network-free capability inventory. No authority or inferred ROI.
const clean = value => typeof value === "string" ? value.trim().toLowerCase() : "";
export function normalizeCapabilities(observations) {
  if (!Array.isArray(observations)) throw new TypeError("observations must be an array");
  const items = new Map();
  for (const observation of observations) {
    if (!observation || typeof observation !== "object") throw new TypeError("invalid observation");
    const provider = clean(observation.provider);
    const model = clean(observation.model);
    const version = clean(observation.version);
    const source = clean(observation.source);
    if (!provider || !model || !source) throw new TypeError("provider, model and source required");
    const key = JSON.stringify([provider, model, version]);
    const state = ["available", "configured", "used", "verified_value"].includes(observation.state) ? observation.state : "unknown";
    const entry = items.get(key) ?? { provider, model, version, states: [], sources: [], cost: null, verifiedValue: null };
    if (!entry.states.includes(state)) entry.states.push(state);
    if (!entry.sources.includes(source)) entry.sources.push(source);
    // No monetary inference: cost and value must have separate, explicit evidence.
    if (observation.cost != null && observation.costEvidence && Number.isFinite(observation.cost) && observation.cost >= 0) {
      entry.cost = { amount: observation.cost, evidence: String(observation.costEvidence) };
    }
    if (observation.verifiedValue != null && observation.valueEvidence && Number.isFinite(observation.verifiedValue)) {
      entry.verifiedValue = { amount: observation.verifiedValue, evidence: String(observation.valueEvidence) };
    }
    items.set(key, entry);
  }
  return [...items.values()].sort((a, b) => JSON.stringify([a.provider,a.model,a.version]).localeCompare(JSON.stringify([b.provider,b.model,b.version])));
}
