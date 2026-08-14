export type AgentIntent = "website_change" | "unsupported";
export function routeIntent(message: string): AgentIntent {
  const isChange = /\b(change|update|add|remove|fix|make|edit|replace|create)\b/i.test(message);
  const namesWebsite = /\b(website|site|web|homepage|page|component|content|copy|style|stylesheet|readme|markdown|repo|repository|code|bug)\b/i.test(message);
  return isChange && namesWebsite ? "website_change" : "unsupported";
}
