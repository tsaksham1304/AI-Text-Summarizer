/**
 * Type declarations for the Puter.js SDK (loaded via <script> tag).
 * @see https://docs.puter.com/AI/chat/
 */

interface PuterAIChatResponse {
  message: {
    content: string;
    role: string;
  };
  finish_reason: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface PuterAIChatOptions {
  model?: string;
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
}

interface PuterAI {
  chat(
    prompt: string | Array<{ role: string; content: string }>,
    options?: PuterAIChatOptions
  ): Promise<PuterAIChatResponse>;
  listModels(): Promise<Array<{ id: string; provider: string }>>;
}

interface Puter {
  ai: PuterAI;
  env: string;
}

declare const puter: Puter;

interface Window {
  puter: Puter;
}
