import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const {projects} = JSON.parse(readFileSync(join(root, 'references.json'), 'utf8'));

function verify(bytes, expected, file) {
  // Compare the original bytes, including line endings, to the pinned Git tree.
  const id = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  if (id !== expected) throw new Error('Content differs from the pinned Git blob. Check ' + file);
}

async function sync({repo, revision, files}) {
  if (!/^[\w-]+\/[\w-]+$/.test(repo) || !/^[a-f0-9]{40}$/.test(revision) || !files.LICENSE) {
    throw new Error('Expected a pinned GitHub repository and license');
  }
  for (const [path, hash] of Object.entries(files)) {
    const parts = path.split('/');
    if (!parts.every(s => /^[\w-]+(?:\.[\w-]+)*$/.test(s)) || !/^[a-f0-9]{40}$/.test(hash)) {
      throw new Error('Invalid reference path or Git ID');
    }
    let dir = root;
    const name = parts.pop();
    for (const part of ['upstream', ...repo.split('/'), revision, ...parts]) {
      dir = join(dir, part);
      const entry = lstatSync(dir, {throwIfNoEntry: false});
      if (!entry) mkdirSync(dir);
      else if (!entry.isDirectory() || entry.isSymbolicLink()) throw new Error('Unsafe directory ' + dir);
    }
    const file = join(dir, name);
    const entry = lstatSync(file, {throwIfNoEntry: false});
    if (entry) {
      if (!entry.isFile()) throw new Error('Expected a regular file at ' + file);
      verify(readFileSync(file), hash, file);
      continue;
    }
    const response = await fetch('https://raw.githubusercontent.com/' + repo + '/' + revision + '/' + path,
      {redirect: 'error', signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(repo + '/' + path + ' returned HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    verify(bytes, hash, file);
    writeFileSync(file, bytes, {flag: 'wx'});
  }
  console.log('Verified ' + repo + ' at ' + revision);
}

try {
  const args = process.argv.slice(2);
  const chosen = projects.filter(p => !args.length || p.repo === args[0]);
  if (args.length > 1 || !chosen.length) throw new Error('Choose one owner/repo from references.json or omit for all.');
  for (const project of chosen) await sync(project);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
