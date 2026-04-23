import OpenAI from "openai";

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  toolCallId?: string;
};

export type ToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (input: unknown) => Promise<unknown>;
};

export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result: unknown;
};

export type ChatResponse = {
  text: string;
  toolCalls: ToolCall[];
};

let cachedClient: OpenAI | null = null;

function getClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }

  cachedClient = new OpenAI({ apiKey });
  return cachedClient;
}

function getModel() {
  return process.env.OPENAI_MODEL ?? "gpt-4o";
}

function toOpenAIMessages(messages: ChatMessage[]) {
  return messages.map((message) => {
    if (message.role === "tool") {
      return {
        role: "tool" as const,
        content: message.content,
        tool_call_id: message.toolCallId ?? "",
      };
    }

    return {
      role: message.role === "system" ? ("developer" as const) : message.role,
      content: message.content,
      ...(message.name ? { name: message.name } : {}),
    };
  });
}

function parseToolArguments(rawArguments: string) {
  try {
    return JSON.parse(rawArguments) as Record<string, unknown>;
  } catch (error) {
    throw new Error(
      `Model returned invalid tool arguments: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
}

function extractAssistantText(content: unknown) {
  if (typeof content === "string") {
    return content;
  }

  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .flatMap((item) => {
      if (
        item &&
        typeof item === "object" &&
        "type" in item &&
        item.type === "text" &&
        "text" in item &&
        typeof item.text === "string"
      ) {
        return [item.text];
      }

      return [];
    })
    .join("\n");
}

export async function transcribeAudio(audioBuffer: Buffer, mimeType: string) {
  const file = await OpenAI.toFile(audioBuffer, `audio.${mimeType.split("/")[1] ?? "webm"}`, {
    type: mimeType,
  });

  const transcription = await getClient().audio.transcriptions.create({
    file,
    model: process.env.OPENAI_TRANSCRIPTION_MODEL ?? "gpt-4o-mini-transcribe",
  });

  return transcription.text;
}

export async function chatWithTools(
  messages: ChatMessage[],
  tools: ToolDefinition[],
  systemPrompt: string,
) {
  const client = getClient();
  const toolCalls: ToolCall[] = [];
  const maxIterations = Number(process.env.OPENAI_TOOL_MAX_ITERATIONS ?? 5);
  const conversation: ChatMessage[] = [{ role: "system", content: systemPrompt }, ...messages];

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const completion = await client.chat.completions.create({
      model: getModel(),
      messages: toOpenAIMessages(conversation),
      tools: tools.map((tool) => ({
        type: "function" as const,
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
        },
      })),
      tool_choice: tools.length > 0 ? "auto" : "none",
    });

    const message = completion.choices[0]?.message;
    if (!message) {
      throw new Error("OpenAI returned no completion choices");
    }

    const assistantText = extractAssistantText(message.content);

    conversation.push({
      role: "assistant",
      content: assistantText,
    });

    if (!message.tool_calls?.length) {
      return {
        text: assistantText,
        toolCalls,
      } satisfies ChatResponse;
    }

    for (const requestedTool of message.tool_calls) {
      if (requestedTool.type !== "function") {
        continue;
      }

      const tool = tools.find((candidate) => candidate.name === requestedTool.function.name);
      if (!tool) {
        throw new Error(`Unknown tool requested: ${requestedTool.function.name}`);
      }

      const parsedArguments = parseToolArguments(requestedTool.function.arguments);
      const result = await tool.execute(parsedArguments);

      toolCalls.push({
        id: requestedTool.id,
        name: requestedTool.function.name,
        arguments: parsedArguments,
        result,
      });

      conversation.push({
        role: "tool",
        content: JSON.stringify(result),
        toolCallId: requestedTool.id,
      });
    }
  }

  throw new Error("OpenAI tool loop exceeded the configured iteration limit");
}

export async function extractFromFile(fileContent: string, extractionPrompt: string) {
  const response = await getClient().responses.create({
    model: getModel(),
    instructions: extractionPrompt,
    input: fileContent,
  });

  return response.output_text;
}
