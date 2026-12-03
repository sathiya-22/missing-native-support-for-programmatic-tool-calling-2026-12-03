import { GoogleGenAI } from '@google/genai';
import { LazyResultStore } from './store.js';
import { CodeExecutionRuntime } from './runtime.js';

/**
 * Optional Real-Gemini Adapter demonstration.
 * Runs ONLY if GEMINI_API_KEY environment variable is present.
 */
async function runGeminiDemo() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log("Skipping Gemini Demo: GEMINI_API_KEY not set.");
    return;
  }

  console.log("Initializing real Gemini adapter...");
  const ai = new GoogleGenAI({ apiKey });
  const store = new LazyResultStore();
  const runtime = new CodeExecutionRuntime(store);

  const prompt = `
    You are an AI data agent with programmatic tool execution capabilities.
    Write a JavaScript snippet that calls tool "queryDatabase" with query "users", 
    stores the heavy result lazily, and returns the lazy reference URI.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  console.log("Gemini Response:", response.text);
}

runGeminiDemo().catch(console.error);
