// Costumes are presentation only. Selection always returns the original catalog index.
const families = [
  /openai|gpt|codex/i,
  /claude|anthropic|opus|sonnet|haiku/i,
  /gemini|google|antigravity/i,
  /deepseek/i,
  /mistral|codestral|devstral/i,
  /grok|\bxai\b/i,
  /llama|\bmeta\b|muse/i,
];

export function costume({ name, slug, provider }) {
  const match = families.findIndex((pattern) =>
    pattern.test(slug + " " + name),
  );
  return match >= 0
    ? match
    : families.findIndex((pattern) => pattern.test(provider));
}

export function receiveCatalog() {
  return new Promise((resolve) => {
    function receive(event) {
      if (
        event.source !== parent ||
        event.data?.type !== "runway:init" ||
        !event.ports[0]
      )
        return;
      const { entries, initial } = event.data;
      if (!Array.isArray(entries) || !entries.length) return;
      window.removeEventListener("message", receive);
      const port = event.ports[0];
      resolve({ entries, initial, send: (index) => port.postMessage(index) });
    }
    window.addEventListener("message", receive);
  });
}
