# MCP Programmatic Code Execution & Lazy Result Loader

## The Real Problem and Who It Affects
Agent frameworks (like LangChain, LlamaIndex, or custom orchestrators) traditionally rely on discrete, synchronous tool calls: the LLM outputs a single tool invocation, the host executes it, returns the full payload, and repeats. 

As agents tackle complex workflows (data science, multi-file refactoring, large DB operations), this creates severe bottlenecks:
1. **Context Bloat:** Returning entire datasets or logs directly into the prompt context window.
2. **Lack of Programmatic Flow:** Agents cannot write short scripts (e.g., Python/JavaScript snippets) that orchestrate multiple tools locally in a sandbox, filter data, and return only the distilled conclusion.
3. **Missing Lazy Loading:** Large tool outputs cannot be referenced by lightweight handles/pointers that the agent can selectively inspect later.

This directly affects AI engineers building robust agentic workflows, multi-agent systems, and code-interpreting pipelines who suffer from sluggish response times and bloated token counts.

## Why This Project Shape / Stack Was Chosen
We built a **TypeScript/Node.js MCP (Model Context Protocol) Server & Runtime Engine**. 
- **TypeScript** provides strict typing for MCP schemas, AST parsing, and safe sandboxed execution wrappers.
- **MCP Protocol compliance** means it can plug directly into any MCP-compatible client or agent framework (Claude Desktop, custom LangChain/LlamaIndex MCP adapters, or CLI agents).
- **In-memory Lazy Reference Store:** Implements pointer handles (`mcp://ref/{id}`) that store heavy payloads out-of-band, allowing agents to fetch slices or search through large results on demand.

## Setup and Usage Instructions (Zero API Keys)
No API keys are required because the core execution engine and MCP server operate deterministically via fixture transcripts and simulated tool calls.

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run tests (Validates code execution, lazy loading, and fixture handling):**
   ```bash
   npm test
   ```

3. **Start the MCP Server (stdio transport for agent integration):**
   ```bash
   npm start
   ```

## Optional Real-LLM Adapter
While the core engine is provider-agnostic and runs on fixtures, an optional Gemini adapter (`src/adapters/gemini.ts`) is included. It uses the `@google/genai` SDK to translate native agent thoughts into programmatic code execution requests.

To enable it (optional):
```bash
export GEMINI_API_KEY="your-api-key"
npm run demo:gemini
```
