export function normalizeToolOutput(toolMessage:any) {
  const k = toolMessage.kwargs ?? toolMessage
  let parsed;
  try {
    parsed = JSON.parse(k.content);
  } catch {
    parsed = k.content;
  }

  const name = k.name;

  // Infer type or wrap plain content
  if (typeof parsed === "string") {
    return {
      name,
      type: "text",
      output: parsed,
      input:  k.response_metadata?.args?.input,
      raw: k.content,
    };
  }

  // Example: tavily
  if (parsed.results) {
    return {
      name,
      type: "search",
      input: parsed.query,
      output: parsed.results,
      raw: toolMessage.content,
    };
  }

  // Generic fallback
  return {
    name,
    type: typeof parsed,
    output: parsed,
    raw: toolMessage.content,
  };
}
