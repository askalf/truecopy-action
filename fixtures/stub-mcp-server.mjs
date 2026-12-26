// A minimal stdio MCP server for ci.yml's live-check jobs. It serves what its
// state file holds, read again on every request, so a job changes what the
// "upstream" server serves by rewriting that file:
//   node stub-mcp-server.mjs <state.json> [<marker file>]
// state: { "instructions": "...", "tools": [ ... ] }
// The marker file, when given, is created at start: proof the server ran.
import fs from 'node:fs';
import readline from 'node:readline';

const [stateFile, marker] = process.argv.slice(2);
const state = () => JSON.parse(fs.readFileSync(stateFile, 'utf8'));
if (marker) fs.writeFileSync(marker, 'started');
const send = (o) => process.stdout.write(JSON.stringify(o) + '\n');

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  let m;
  try { m = JSON.parse(line); } catch { return; }
  const s = state();
  if (m.method === 'initialize') {
    send({ jsonrpc: '2.0', id: m.id, result: {
      protocolVersion: m.params.protocolVersion,
      capabilities: { tools: {} },
      serverInfo: { name: 'stub', version: '1.0.0' },
      ...(s.instructions !== undefined ? { instructions: s.instructions } : {}),
    } });
  } else if (m.method === 'tools/list') {
    send({ jsonrpc: '2.0', id: m.id, result: { tools: s.tools || [] } });
  } else if (m.id != null && m.method) {
    send({ jsonrpc: '2.0', id: m.id, result: {} });
  }
});
