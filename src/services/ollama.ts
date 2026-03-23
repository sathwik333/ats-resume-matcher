const OLLAMA_BASE = 'http://localhost:11434';
const ANALYSIS_TIMEOUT_MS = 120_000;

export async function checkOllamaHealth(): Promise<boolean> {
  try {
    const res = await fetch(OLLAMA_BASE, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getModels(): Promise<string[]> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, { signal: AbortSignal.timeout(5000) });
    const data = await res.json();
    return data.models?.map((m: { name: string }) => m.name) ?? [];
  } catch {
    return [];
  }
}

export function analyzeResume(model: string, systemPrompt: string, userPrompt: string) {
  const controller = new AbortController();
  const timeoutSignal = AbortSignal.timeout(ANALYSIS_TIMEOUT_MS);
  const combinedSignal = AbortSignal.any([controller.signal, timeoutSignal]);

  const resultPromise = (async (): Promise<string> => {
    const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        stream: true,
        format: 'json',
      }),
      signal: combinedSignal,
    });

    if (!res.ok) {
      throw new Error(`Ollama returned ${res.status}: ${res.statusText}`);
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder('utf-8', { stream: true });
    let buffer = '';
    let lineBuffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        lineBuffer += decoder.decode(value, { stream: true });
        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const parsed = JSON.parse(line);
          if (parsed.message?.content) buffer += parsed.message.content;
        }
      }
      lineBuffer += decoder.decode();
      if (lineBuffer.trim()) {
        const parsed = JSON.parse(lineBuffer);
        if (parsed.message?.content) buffer += parsed.message.content;
      }
    } finally {
      reader.releaseLock();
    }

    return buffer;
  })();

  return { controller, resultPromise };
}
