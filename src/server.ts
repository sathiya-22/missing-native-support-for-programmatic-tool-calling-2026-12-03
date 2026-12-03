import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { LazyResultStore } from './store.js';
import { CodeExecutionRuntime } from './runtime.js';

export function createMCPServer(store: LazyResultStore, runtime: CodeExecutionRuntime) {
  const server = new Server(
    {
      name: 'mcp-code-execution-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Mock domain tools that agents might orchestrate
  const mockTools = {
    queryDatabase: async ({ query }: { query: string }) => {
      // Simulate heavy DB fetch returning 10,000 rows
      const rows = Array.from({ length: 10000 }, (_, i) => ({ id: i, item: `Record_${i}`, val: Math.random() * 100 }));
      return { total: rows.length, rows };
    },
    fetchExternalAPI: async ({ endpoint }: { endpoint: string }) => {
      return { status: 200, data: { endpoint, payload: [1, 2, 3, 4, 5] } };
    }
  };

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'execute_code',
          description: 'Execute programmatic JS/TS code to orchestrate multiple tools, filter heavy payloads, and return lazy references.',
          inputSchema: {
            type: 'object',
            properties: {
              script: {
                type: 'string',
                description: 'Async JavaScript code snippet. Available globals: call(toolName, args), store.lazy(data), store.fetch(uri), print(...args).'
              }
            },
            required: ['script']
          }
        },
        {
          name: 'fetch_lazy_result',
          description: 'Fetch a slice or the full content of a heavy result stored previously via a lazy reference URI.',
          inputSchema: {
            type: 'object',
            properties: {
              uri: { type: 'string', description: 'The mcp://ref/{id} URI' },
              path: { type: 'string', description: 'Optional dot-notation path to query a slice of the data' }
            },
            required: ['uri']
          }
        }
      ],
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (name === 'execute_code') {
      const script = (args as any).script;
      const { result, logs } = await runtime.executeScript(script, mockTools);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ result, logs }, null, 2),
          },
        ],
      };
    }

    if (name === 'fetch_lazy_result') {
      const { uri, path } = args as any;
      const data = path ? store.querySlice(uri, path) : store.get(uri);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    }

    throw new Error(`Unknown tool: ${name}`);
  });

  return server;
}
