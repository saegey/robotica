export type AgentIntent = "website_change" | "groovenet_track_search" | "unsupported";
export function routeIntent(message: string): AgentIntent {
  if (/\b(search|find|look up)\b/i.test(message) && /\b(groovenet|track|tracks|record|records|music)\b/i.test(message)) return "groovenet_track_search";
  const isChange = /\b(change|update|add|remove|fix|make|edit|replace|create)\b/i.test(message);
  const namesWebsite = /\b(website|site|web|homepage|page|component|content|copy|style|stylesheet|readme|markdown|repo|repository|code|bug)\b/i.test(message);
  return isChange && namesWebsite ? "website_change" : "unsupported";
}

export function extractGroovenetSearchQuery(message: string) {
  return message.replace(/^(?:please\s+)?(?:search|find|look up)(?:\s+(?:groovenet|my))?(?:\s+(?:tracks?|music|records?))?(?:\s+for)?\s*/i, "").trim();
}
