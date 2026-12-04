import { lstat, readFile, realpath } from 'node:fs/promises';
import { resolve, join, relative, isAbsolute } from 'node:path';
import { parseSkill } from './skill-registry.mjs';

// Import only SKILL.md instructions. Scripts and other resources are never executed.
export async function importSkillDirectory(directory, { root = directory, registry = null } = {}) {
  const allowedRoot = await realpath(resolve(root));
  const actualDirectory = await realpath(resolve(directory));
  const actualRelative = relative(allowedRoot, actualDirectory);
  if (actualRelative === '..' || actualRelative.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')) || isAbsolute(actualRelative)) {
    throw new Error('Skill directory symlink escape');
  }
  const skillPath = join(actualDirectory, 'SKILL.md');
  const info = await lstat(skillPath);
  if (!info.isFile() || info.isSymbolicLink() || info.size > 256 * 1024) throw new Error('Invalid SKILL.md file');
  const source = await readFile(skillPath, 'utf8');
  const skill = parseSkill(source, { origin: actualDirectory });
  return registry ? registry.register(source, { origin: actualDirectory }) : skill;
}
