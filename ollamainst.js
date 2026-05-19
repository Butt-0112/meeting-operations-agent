const OLLAMA_URL = "https://ollama-production-2f5c.up.railway.app"; // <-- change this

async function pullModel() {
  console.log("Pulling embeddinggemma from:", OLLAMA_URL);
  console.log("This may take a few minutes...\n");

  const response = await fetch(`${OLLAMA_URL}/api/pull`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "embeddinggemma" }),
  });

  if (!response.ok) {
    console.error("Request failed:", response.status, response.statusText);
    process.exit(1);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split("\n").filter(Boolean);

    for (const line of lines) {
      try {
        const json = JSON.parse(line);
        if (json.status) {
          if (json.total && json.completed) {
            const percent = ((json.completed / json.total) * 100).toFixed(1);
            process.stdout.write(`\r${json.status}: ${percent}%   `);
          } else {
            console.log(json.status);
          }
        }
        if (json.error) {
          console.error("\nError:", json.error);
          process.exit(1);
        }
      } catch {
        // skip non-JSON lines
      }
    }
  }

  console.log("\n\nDone! embeddinggemma is ready to use.");
}

pullModel().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});