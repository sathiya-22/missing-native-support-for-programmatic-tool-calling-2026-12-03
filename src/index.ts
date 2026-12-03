import { LazyResultStore } from './store.js';
import { CodeExecutionRuntime } from './runtime.js';
import { createMCPServer } from './server.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

async function main() {
  const store = new LazyResultStore();
  const runtime = new CodeExecutionRuntime(store);
  const server = createMCPServer(store, runtime);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP Code Execution & Lazy Loading Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error in MCP server:', error);
  process.exit(1);
});
