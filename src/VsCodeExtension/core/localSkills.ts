import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { findSkillFolders, SKILL_FILE } from './links.ts';
import { isInside } from './validation.ts';

/**
 * Local skills live in the team repository itself, declared in skill.json as
 * `{ "path": "skills/<name>" }`. Nothing is downloaded: the folder is versioned, pulled and
 * pushed with the team repository, so editing a local skill is the normal workflow and its
 * changes show up in the Changes card.
 *
 * skill.json comes from a shared repository, so the folder is checked once symlinks are
 * resolved: a committed symlink must never get `~/.ssh` (or anything outside the repository)
 * linked into an AI tool's skills folder.
 */

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/** Absolute folder of a local skill. `relPath` is the normalised path from the manifest parser. */
export function localSkillDir(repoDir: string, relPath: string): string {
    return path.join(repoDir, ...relPath.split('/'));
}

/**
 * Checks that a local skill folder exists, stays inside the team repository once symlinks are
 * resolved, and holds at least one SKILL.md (at its root, or one per sub-folder like any other
 * skill collection). Returns the problem, or undefined when the skill can be used.
 */
export async function checkLocalSkill(repoDir: string, name: string, relPath: string): Promise<string | undefined> {
    const dir = localSkillDir(repoDir, relPath);
    let real: string;
    let realRepo: string;
    let isFolder: boolean;
    try {
        realRepo = await fs.realpath(repoDir);
        real = await fs.realpath(dir);
        isFolder = (await fs.stat(real)).isDirectory();
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
            return `${relPath} does not exist in the team repository.`;
        }
        return `Cannot read ${relPath}: ${errorMessage(error)}`;
    }
    if (!isInside(realRepo, real) || path.resolve(real) === path.resolve(realRepo)) {
        return `${relPath} points outside the team repository, so it is not used.`;
    }
    if (!isFolder) {
        return `${relPath} is not a folder.`;
    }
    if ((await findSkillFolders(name, dir)).length === 0) {
        return `${relPath} has no ${SKILL_FILE}.`;
    }
    return undefined;
}

/** YAML plain scalars like `yes` or `1.0` are not strings, so quote anything unusual. */
function yamlName(name: string): string {
    const plain = /^[a-z][a-z0-9-]*$/.test(name) && !['true', 'false', 'null', 'yes', 'no', 'on', 'off', 'y', 'n'].includes(name);
    return plain ? name : JSON.stringify(name);
}

export function skillTemplate(name: string): string {
    return [
        '---',
        `name: ${yamlName(name)}`,
        'description: Describe what this skill does and when it should be used.',
        '---',
        '',
        `# ${name}`,
        '',
        'Write the instructions for this skill here.',
        '',
    ].join('\n');
}

/**
 * Creates `<relPath>/SKILL.md` from a starter template when the folder does not exist yet, so a
 * new local skill can be written right away. An existing folder is never touched. Returns true
 * when the skill was created.
 */
export async function scaffoldLocalSkill(repoDir: string, name: string, relPath: string): Promise<boolean> {
    const dir = localSkillDir(repoDir, relPath);
    try {
        await fs.lstat(dir);
        return false;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw error;
        }
    }
    // A committed symlink higher up (`skills -> /elsewhere`) must not make us write outside.
    let existing = path.dirname(dir);
    for (;;) {
        try {
            await fs.lstat(existing);
            break;
        } catch {
            existing = path.dirname(existing);
        }
    }
    if (!isInside(await fs.realpath(repoDir), await fs.realpath(existing))) {
        throw new Error(`${relPath} points outside the team repository.`);
    }
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, SKILL_FILE), skillTemplate(name), { encoding: 'utf8', flag: 'wx' });
    return true;
}
