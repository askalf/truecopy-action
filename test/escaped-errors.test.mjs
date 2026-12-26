// The action's errors name the input they refuse. This runs the scripts of both
// steps, taken from action.yml, with inputs that hold a percent sign, a carriage
// return and a line break followed by a workflow command, and checks that each
// error stays one line with the value escaped the way the runner reads it back.
//   node test/escaped-errors.test.mjs
// Nothing is installed and no network is used: npm and curl are stand-ins.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const action = fs.readFileSync(new URL('../action.yml', import.meta.url), 'utf8').split('\n');

// The `run: |` block of the step with this id, without its indentation.
function script(id) {
  const step = action.indexOf(`      id: ${id}`);
  const run = action.indexOf('      run: |', step);
  assert.ok(step > 0 && run > step, `action.yml has no '${id}' step with a script`);
  let end = run + 1;
  while (end < action.length && (action[end] === '' || action[end].startsWith('        '))) end++;
  return action.slice(run + 1, end).map((l) => l.slice(8)).join('\n');
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'escaped-errors-'));
const bin = path.join(tmp, 'bin');
fs.mkdirSync(bin);
// `npm -v` answers with a version; every other npm or curl call fails.
fs.writeFileSync(path.join(bin, 'npm'), '#!/bin/sh\nif [ "$1" = -v ]; then echo "${STUB_NPM:-11.0.0}"; exit 0; fi\nexit 1\n', { mode: 0o755 });
fs.writeFileSync(path.join(bin, 'curl'), '#!/bin/sh\nexit 22\n', { mode: 0o755 });

const BAD = 'x%y\r\n::error::forged';
const ESCAPED = 'x%25y%0D%0A::error::forged';
// Literal backslashes, which only bash's xpg_echo option turns into a line break.
const BACKSLASH = 'x\\n::error::forged';

function run(id, env) {
  const r = spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', script(id)], {
    cwd: tmp,
    encoding: 'utf8',
    env: {
      ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, RUNNER_TEMP: tmp,
      GITHUB_OUTPUT: path.join(tmp, 'output'), GITHUB_PATH: path.join(tmp, 'path'), GITHUB_STEP_SUMMARY: path.join(tmp, 'summary'),
      TRUECOPY_CMD: 'verify', TRUECOPY_MCP: 'false', TRUECOPY_MCP_STRICT: 'false', TRUECOPY_MCP_CONFIG: '',
      TRUECOPY_VERSION: '0.11.0', TRUECOPY_BIN: bin, TRUECOPY_REF: 'v0.11.0', TRUECOPY_ATTEST: 'false', ...env,
    },
  });
  return { status: r.status, lines: `${r.stdout}\n${r.stderr}`.split(/\r\n|\r|\n/) };
}

const cases = [
  ['mcp', 'run', (v) => ({ TRUECOPY_MCP: v })],
  ['mcp-strict', 'run', (v) => ({ TRUECOPY_MCP: 'true', TRUECOPY_MCP_STRICT: v })],
  ['command', 'run', (v) => ({ TRUECOPY_CMD: v })],
  ['command with mcp', 'run', (v) => ({ TRUECOPY_CMD: v, TRUECOPY_MCP: 'true' })],
  ['truecopy-ref', 'install', (v) => ({ TRUECOPY_REF: v })],
  ['truecopy-ref, npm 12', 'install', (v) => ({ TRUECOPY_REF: v, STUB_NPM: '12.0.0' })],
  ['truecopy-ref shaped like a release', 'install', (v) => ({ TRUECOPY_REF: `v1.2.3${v}` })],
];

let failed = 0;
for (const [name, step, env] of cases) {
  for (const [kind, value, shown, extra] of [
    ['line break', BAD, ESCAPED, {}],
    ['backslash n under xpg_echo', BACKSLASH, BACKSLASH, { BASHOPTS: 'xpg_echo' }],
  ]) {
    try {
      const { status, lines } = run(step, { ...env(value), ...extra });
      assert.notEqual(status, 0, 'the step passed');
      assert.deepEqual(lines.filter((l) => l.startsWith('::error::forged')), [], 'the value started a command of its own');
      const errors = lines.filter((l) => l.startsWith('::error::'));
      assert.equal(errors.length, 1, `expected one error line, got ${JSON.stringify(errors)}`);
      assert.ok(errors[0].includes(shown), `expected ${JSON.stringify(shown)} in ${JSON.stringify(errors[0])}`);
      console.log(`ok   ${name}: ${kind}`);
    } catch (e) {
      failed++;
      console.error(`FAIL ${name}: ${kind}: ${e.message}`);
    }
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log(`\nall ${cases.length * 2} passed`);
