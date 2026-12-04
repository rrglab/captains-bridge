import { mkdir, open, readFile, link, unlink, lstat, readdir } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { isAbsolute, join } from 'node:path';
import { parseSkill } from './skill-registry.mjs';

const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;
const requireId = (value) => { if (typeof value !== 'string' || !ID.test(value)) throw new TypeError('INVALID_SCOPE_ID'); return value; };
const fileKey = (...parts) => createHash('sha256').update(JSON.stringify(parts.map(requireId))).digest('hex');
export function createSkillFileStore({ directory } = {}) {
  if (typeof directory !== 'string' || !isAbsolute(directory) || directory === '/') throw new TypeError('INVALID_SKILL_STORE_DIRECTORY');
  async function init() { await mkdir(directory, { recursive:true, mode:0o700 }); }
  async function save({ tenantId, agentId, source }) {
    const skill = parseSkill(source);
    const key = fileKey(tenantId, agentId, skill.name);
    const path = join(directory, key + '.json');
    const record = JSON.stringify({ kind:'hermes.skill.v1', tenantId, agentId, name:skill.name, digest:skill.digest, source });
    if (Buffer.byteLength(record) > 300000) throw new RangeError('SKILL_RECORD_TOO_LARGE');
    await init();
    // Create-only prevents silent replacement of a skill with a different digest.
    const existing = await load({ tenantId, agentId, name:skill.name });
    if (existing) {
      if (existing.digest !== skill.digest) throw new Error('SKILL_VERSION_CONFLICT');
      return existing;
    }
    const tmp = join(directory, key + '.' + randomUUID() + '.tmp');
    let handle;
    try {
      handle = await open(tmp, 'wx', 0o600);
      await handle.writeFile(record); await handle.sync(); await handle.close(); handle = null;
      try { await link(tmp, path); }
      catch (error) { if (error?.code !== 'EEXIST') throw error; }
      const stored = await load({ tenantId, agentId, name:skill.name });
      if (stored.digest !== skill.digest) throw new Error('SKILL_VERSION_CONFLICT');
      return stored;
    } finally { if (handle) await handle.close(); await unlink(tmp).catch(e => { if (e?.code !== 'ENOENT') throw e; }); }
  }
  async function load({ tenantId, agentId, name }) {
    const key = fileKey(tenantId, agentId, name);
    const path = join(directory, key + '.json');
    let info;
    try { info = await lstat(path); } catch (error) { if (error?.code === 'ENOENT') return null; throw error; }
    if (!info.isFile() || info.isSymbolicLink() || info.size > 300000) throw new Error('SKILL_RECORD_INVALID');
    const record = JSON.parse(await readFile(path, 'utf8'));
    if (record.kind !== 'hermes.skill.v1' || record.tenantId !== tenantId || record.agentId !== agentId || record.name !== name) throw new Error('SKILL_RECORD_INVALID');
    const skill = parseSkill(record.source);
    if (skill.digest !== record.digest || skill.name !== name) throw new Error('SKILL_RECORD_INVALID');
    return skill;
  }
  async function list({ tenantId, agentId }) {
    requireId(tenantId); requireId(agentId);
    let names;
    try { names = await readdir(directory); } catch(error) { if(error?.code==='ENOENT') return Object.freeze([]); throw error; }
    if(names.length > 10000) throw new Error('SKILL_STORE_TOO_LARGE');
    const skills=[];
    for(const file of names) {
      if(!/^[a-f0-9]{64}\.json$/.test(file)) continue;
      const path=join(directory,file);
      const info=await lstat(path);
      if(!info.isFile()||info.isSymbolicLink()||info.size>300000)throw new Error('SKILL_RECORD_INVALID');
      const record=JSON.parse(await readFile(path,'utf8'));
      if(record.kind!=='hermes.skill.v1'||typeof record.name!=='string'||!ID.test(record.tenantId)||!ID.test(record.agentId)||file!==fileKey(record.tenantId,record.agentId,record.name)+'.json')throw new Error('SKILL_RECORD_INVALID');
      if(record.tenantId!==tenantId||record.agentId!==agentId)continue;
      const skill=parseSkill(record.source);
      if(skill.name!==record.name||skill.digest!==record.digest)throw new Error('SKILL_RECORD_INVALID');
      skills.push({name:skill.name,description:skill.description,digest:skill.digest});
    }
    return Object.freeze(skills);
  }
  return Object.freeze({ kind:'hermes.skill-file-store.v1', save, load, list });
}
