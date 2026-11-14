import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import * as path from 'node:path';
import { after, describe, test } from 'node:test';
import { checkLocalSkill, localSkillDir, scaffoldLocalSkill, skillTemplate } from '../../VsCodeExtension/core/localSkills.ts';
import { Sandbox } from '../helpers.ts';

const sandbox = new Sandbox('mindpool-local-');
after(() => sandbox.cleanup());
let counter = 0;

/** A fresh team repository folder with the given files. */
function repo(files: Record<string, string> = {}): string {
    const dir = sandbox.path(`r${++counter}`, 'team');
    mkdirSync(dir, { recursive: true });
    for (const [file, content] of Object.entries(files)) {
        sandbox.write(path.relative(sandbox.root, path.join(dir, file)), content);
    }
    return dir;
}

describe('checkLocalSkill', () => {
    test('a folder with a SKILL.md, or a collection of skill folders, is usable', async () => {
        const dir = repo({ 'skills/notes/SKILL.md': '# notes\n', 'pack/pdf/SKILL.md': '# pdf\n', 'pack/xlsx/SKILL.md': '# xlsx\n' });
        assert.equal(await checkLocalSkill(dir, 'notes', 'skills/notes'), undefined);
        assert.equal(await checkLocalSkill(dir, 'pack', 'pack'), undefined);
        assert.equal(localSkillDir(dir, 'skills/notes'), path.join(dir, 'skills', 'notes'));
    });

    test('reports a missing folder, a file, and a folder without SKILL.md', async () => {
        const dir = repo({ 'skills/empty/README.md': '# not a skill\n', 'notes.md': '# file\n' });
        assert.match((await checkLocalSkill(dir, 'gone', 'skills/gone')) ?? '', /skills\/gone does not exist in the team repository/);
        assert.match((await checkLocalSkill(dir, 'notes', 'notes.md')) ?? '', /is not a folder/);
        assert.match((await checkLocalSkill(dir, 'empty', 'skills/empty')) ?? '', /skills\/empty has no SKILL.md/);
    });

    test('refuses a committed symlink that leads outside the repository', { skip: process.platform === 'win32' }, async () => {
        const dir = repo();
        const outside = sandbox.path(`outside-${counter}`);
        sandbox.write(path.relative(sandbox.root, path.join(outside, 'SKILL.md')), '# secrets\n');
        mkdirSync(path.join(dir, 'skills'), { recursive: true });
        symlinkSync(outside, path.join(dir, 'skills', 'evil'), 'dir');
        symlinkSync(dir, path.join(dir, 'skills', 'root'), 'dir');
        assert.match((await checkLocalSkill(dir, 'evil', 'skills/evil')) ?? '', /points outside the team repository/);
        assert.match((await checkLocalSkill(dir, 'root', 'skills/root')) ?? '', /points outside the team repository/, 'the repository root itself is refused');
    });
});

describe('scaffoldLocalSkill', () => {
    test('creates the folder with a starter SKILL.md, and never touches an existing folder', async () => {
        const dir = repo({ 'skills/kept/notes.md': 'mine\n' });
        assert.equal(await scaffoldLocalSkill(dir, 'release-notes', 'skills/release-notes'), true);
        const created = readFileSync(path.join(dir, 'skills', 'release-notes', 'SKILL.md'), 'utf8');
        assert.equal(created, skillTemplate('release-notes'));
        assert.match(created, /^---\nname: release-notes\ndescription: .+\n---\n/);
        assert.equal(await checkLocalSkill(dir, 'release-notes', 'skills/release-notes'), undefined, 'the new skill is usable right away');

        assert.equal(await scaffoldLocalSkill(dir, 'kept', 'skills/kept'), false);
        assert.equal(existsSync(path.join(dir, 'skills', 'kept', 'SKILL.md')), false, 'an existing folder is left as it is');
    });

    test('refuses to write through a symlink that leads outside the repository', { skip: process.platform === 'win32' }, async () => {
        const dir = repo();
        const outside = sandbox.path(`outside-${counter}`);
        mkdirSync(outside, { recursive: true });
        symlinkSync(outside, path.join(dir, 'skills'), 'dir');
        await assert.rejects(scaffoldLocalSkill(dir, 'x', 'skills/x'), /points outside the team repository/);
        assert.equal(existsSync(path.join(outside, 'x')), false, 'nothing written outside');
    });

    test('the template quotes names YAML would not read as plain strings', () => {
        assert.match(skillTemplate('notes'), /^name: notes$/m);
        assert.match(skillTemplate('yes'), /^name: "yes"$/m);
        assert.match(skillTemplate('My.Skill'), /^name: "My.Skill"$/m);
        assert.match(skillTemplate('1.0'), /^name: "1.0"$/m);
    });
});
