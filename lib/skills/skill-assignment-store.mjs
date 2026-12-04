import { mkdir, open, readFile, link, unlink, lstat } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { isAbsolute, join } from 'node:path';
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;
function check(value) { if (typeof value !== 'string' || !ID.test(value)) throw new TypeError('INVALID_SCOPE_ID'); return value; }
const keyFor = (tenantId, agentId, toolId) => createHash('sha256').update(JSON.stringify([check(tenantId),check(agentId),check(toolId)])).digest('hex');
export function createSkillAssignmentStore({directory}={}) {
 if (typeof directory !== 'string' || !isAbsolute(directory) || directory === '/') throw new TypeError('INVALID_ASSIGNMENT_DIRECTORY');
 async function get({tenantId,agentId,toolId}) {
  const path=join(directory,keyFor(tenantId,agentId,toolId)+'.json');
  let stat; try { stat=await lstat(path); } catch(e) { if(e.code==='ENOENT') return null; throw e; }
  if(!stat.isFile() || stat.isSymbolicLink() || stat.size>8192) throw new Error('ASSIGNMENT_RECORD_INVALID');
  const row=JSON.parse(await readFile(path,'utf8'));
  if(row.kind!=='hermes.tool-assignment.v1'||row.tenantId!==tenantId||row.agentId!==agentId||row.toolId!==toolId||row.enabled!==true) throw new Error('ASSIGNMENT_RECORD_INVALID');
  return Object.freeze(row);
 }
 async function assign({tenantId,agentId,toolId}) {
  const key=keyFor(tenantId,agentId,toolId);
  const existing=await get({tenantId,agentId,toolId}); if(existing) return existing;
  await mkdir(directory,{recursive:true,mode:0o700});
  const record=JSON.stringify({kind:'hermes.tool-assignment.v1',tenantId,agentId,toolId,enabled:true});
  const tmp=join(directory,key+'.'+randomUUID()+'.tmp'); const target=join(directory,key+'.json');
  let file;
  try { file=await open(tmp,'wx',0o600); await file.writeFile(record); await file.sync(); await file.close(); file=null;
   try { await link(tmp,target); } catch(e) { if(e.code!=='EEXIST') throw e; }
   return await get({tenantId,agentId,toolId});
  } finally { if(file) await file.close(); await unlink(tmp).catch(e=>{if(e.code!=='ENOENT') throw e;}); }
 }
 async function resolve({tenantId,agentId,toolIds}) {
  if(!Array.isArray(toolIds) || toolIds.length>100) throw new TypeError('INVALID_TOOL_IDS');
  const results=[]; for(const toolId of new Set(toolIds)) { const row=await get({tenantId,agentId,toolId}); if(row) results.push(row); }
  return Object.freeze(results);
 }
 return Object.freeze({get,assign,resolve});
}
