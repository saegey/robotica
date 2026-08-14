import { z } from "zod";

const trackSchema = z.object({
  track_id: z.string(),
  friend_id: z.coerce.number(),
  title: z.string().nullable().optional(),
  artist: z.string().nullable().optional(),
  album: z.string().nullable().optional(),
  bpm: z.coerce.number().nullable().optional(),
  key: z.string().nullable().optional(),
  star_rating: z.coerce.number().nullable().optional(),
}).passthrough();

export const searchGroovenetTracksInput = z.object({
  query: z.string().trim().min(1).max(500),
  limit: z.number().int().min(1).max(25).default(10),
  friendId: z.number().int().positive().optional(),
});

const trackSearchResponseSchema = z.object({
  hits: z.array(trackSchema),
  estimatedTotalHits: z.number(),
  offset: z.number(),
  limit: z.number(),
  processingTimeMs: z.number(),
});

export type GroovenetTrackSearch = z.infer<typeof trackSearchResponseSchema>;
export type GroovenetTrackSearchInput = z.input<typeof searchGroovenetTracksInput>;

export class GroovenetClient {
  constructor(private readonly config: { baseUrl: string; apiKey?: string }, private readonly fetcher: typeof fetch = fetch) {}

  async searchTracks(raw: GroovenetTrackSearchInput): Promise<GroovenetTrackSearch> {
    const input = searchGroovenetTracksInput.parse(raw);
    const url = new URL(`${this.config.baseUrl.replace(/\/$/, "")}/tracks/search`);
    url.searchParams.set("q", input.query);
    url.searchParams.set("limit", String(input.limit));
    if (input.friendId) url.searchParams.set("friend_id", String(input.friendId));
    const response = await this.fetcher(url, { headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : undefined });
    if (!response.ok) throw new Error(`Groovenet API request failed (${response.status}): ${(await response.text()).slice(0, 500)}`);
    return trackSearchResponseSchema.parse(await response.json());
  }
}

export function groovenetClientFromEnvironment(environment: NodeJS.ProcessEnv = process.env) {
  const baseUrl = environment.GROOVENET_API_BASE;
  if (!baseUrl) throw new Error("GROOVENET_API_BASE is required for Groovenet tools.");
  return new GroovenetClient({ baseUrl, apiKey: environment.GROOVENET_API_KEY });
}
