type OllamaMessage = {
  role: "system" | "user";
  content: string;
};

export async function askOllama(messages: OllamaMessage[]) {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL ?? "llama3.1";
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, stream: false })
  });
  if (!response.ok) {
    throw new Error("Nao foi possivel consultar o Ollama.");
  }
  const data = (await response.json()) as { message?: { content?: string } };
  return data.message?.content ?? "Nao consegui gerar uma resposta agora.";
}
