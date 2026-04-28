export type AIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type GenerateTextInput = {
  messages: AIMessage[];
  temperature?: number;
  signal?: AbortSignal;
};

export type GenerateJsonInput = GenerateTextInput;

export type StreamTextInput = GenerateTextInput;

export type AIProvider = {
  name: string;
  generateText(input: GenerateTextInput): Promise<string>;
  generateJson<T>(input: GenerateJsonInput): Promise<T>;
  streamText(input: StreamTextInput): AsyncIterable<string>;
};
