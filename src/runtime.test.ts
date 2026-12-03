import test from 'node:test';
import assert from 'node:assert';
import { LazyResultStore } from './store.js';
import { CodeExecutionRuntime } from './runtime.js';

test('Programmatic execution runtime handles tool orchestration and lazy results', async () => {
  const store = new LazyResultStore();
  const runtime = new CodeExecutionRuntime(store);

  const mockTools = {
    heavyQuery: async () => ({
      records: Array.from({ length: 1000 }, (_, i) => ({ id: i, score: i * 2 }))
    })
  };

  const script = `
    print("Starting heavy data processing...");
    const raw = await call("heavyQuery", {});
    print("Fetched records count:", raw.records.length);
    
    // Filter top scorers
    const filtered = raw.records.filter(r => r.score > 1900);
    
    // Store heavy result lazily and return pointer
    const ref = store.lazy(filtered);
    return { count: filtered.length, reference: ref };
  `;

  const { result, logs } = await runtime.executeScript(script, mockTools);

  assert.strictEqual(logs.length, 2);
  assert.strictEqual(result.count, 50);
  assert.ok(result.reference.startsWith('mcp://ref/'));

  // Test lazy result fetching via store directly
  const fetchedSlice = store.get(result.reference);
  assert.strictEqual(fetchedSlice.length, 50);
  assert.strictEqual(fetchedSlice[0].score, 1902);
});
