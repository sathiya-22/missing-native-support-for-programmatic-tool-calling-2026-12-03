/**
 * Provider-agnostic LLM Adapter interface for testing agent transcripts & tool call validation
 * with zero required API keys.
 */
export interface LLMResponse {
  thought: string;
  codeScript?: string;
  toolCall?: { name: string; args: any };
}

export interface AgentAdapter {
  complete(prompt: string): Promise<LLMResponse>;
}

export class FixtureAgentAdapter implements AgentAdapter {
  constructor(private fixtureTranscript: LLMResponse[]) {}

  async complete(_prompt: string): Promise<LLMResponse> {
    const response = this.fixtureTranscript.shift();
    if (!response) {
      return { thought: "Task completed.", codeScript: "return { status: 'done' };" };
    }
    return response;
  }
}
