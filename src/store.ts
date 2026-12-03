/**
 * Lazy Result Store
 * Holds large payloads out-of-band and returns lightweight pointer handles (mcp://ref/{id})
 * to prevent context window bloat during agent tool execution.
 */
export class LazyResultStore {
  private store = new Map<string, { data: any; createdAt: number; ttl: number }>();

  public put(data: any, ttlMs: number = 300000): string {
    const id = Math.random().toString(36.substring(2), 9);
    this.store.set(id, {
      data,
      createdAt: Date.now(),
      ttl: ttlMs,
    });
    return `mcp://ref/${id}`;
  }

  public get(refUri: string): any {
    const match = refUri.match(/^mcp:\/\/ref\/(.+)$/);
    if (!match) throw new Error(`Invalid lazy reference URI: ${refUri}`);
    
    const id = match[1];
    const entry = this.store.get(id);
    if (!entry) throw new Error(`Reference expired or not found: ${id}`);

    if (Date.now() - entry.createdAt > entry.ttl) {
      this.store.delete(id);
      throw new Error(`Reference expired: ${id}`);
    }

    return entry.data;
  }

  public querySlice(refUri: string, path: string): any {
    const data = this.get(refUri);
    // Simple dot-notation path traversal (e.g. "users.slice(0, 10)")
    const parts = path.split('.');
    let current = data;
    for (const part of parts) {
      if (current === undefined || current === null) return undefined;
      current = current[part];
    }
    return current;
  }
}
