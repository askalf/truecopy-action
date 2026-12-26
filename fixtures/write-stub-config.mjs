// Sets up a project directory whose MCP client config starts the stub server:
//   node write-stub-config.mjs <dir>
// Writes <dir>/state.json (what the stub serves) and <dir>/.mcp.json. The stub
// creates <dir>/started when it runs, so a job can tell whether it was started.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.argv[2]);
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(path.join(here, 'stub-mcp-state.json'), path.join(dir, 'state.json'));
const config = { mcpServers: { stub: {
  command: 'node',
  args: [path.join(here, 'stub-mcp-server.mjs'), path.join(dir, 'state.json'), path.join(dir, 'started')],
} } };
fs.writeFileSync(path.join(dir, '.mcp.json'), JSON.stringify(config, null, 2) + '\n');
