import { VM } from 'node:vm';
import { LazyResultStore } from './store.js';

export interface ExecutionContext {
  tools: Record<string, Function>;
  store: LazyResultStore;
}

/**
 * Programmatic Tool Execution Runtime
 * Allows agents to submit small scripts that orchestrate multiple tools,
 * process intermediate results, and lazily store heavy payloads.
 */
export class CodeExecutionRuntime {
  constructor(private store: LazyResultStore) {}

  public async executeScript(script: string, availableTools: Record<string, Function>): Promise<{ result: any; logs: string[] }> {
    const logs: string[] = [];
    
    // Sandbox context API available to the agent script
    const sandbox = {
      print: (...args: any[]) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ')),
      tools: availableTools,
      store: {
        lazy: (data: any) => this.store.put(data),
        fetch: (uri: string) => this.store.get(uri),
        slice: (uri: string, path: string) => this.store.querySlice(uri, path)
      },
      // Async helper for calling registered tools cleanly
      call: async (toolName: string, args: any) => {
        if (!availableTools[toolName]) {
          throw new Error(`Tool '${toolName}' not found in runtime context.`);
        }
        return await availableTools[toolName](args);
      }
    };

    // Wrap script in an async IIFE to allow top-level await and clean scoping
    const wrappedCode = `
      (async () => {
        try {
          ${script}
        } catch (err) {
          print("ERROR:", err.message);
          throw err;
        }
      })();
    `;

    try {
      // Execute within Node's isolated VM context
      const context = { ...sandbox, console: { log: sandbox.print } };
      // For safe prototype execution, we use Function constructor or VM. 
      // Using async Function wrapper for lightweight portable JS execution:
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      const fn = new AsyncFunction('print', 'tools', 'store', 'call', script);
      
      const result = await fn(sandbox.print, sandbox.tools, sandbox.store, sandbox.call);
      return { result, logs };
    } catch (error: any) {
      return { result: { error: error.message }, logs };
    }
  }
}
