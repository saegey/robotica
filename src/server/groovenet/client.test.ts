import { describe, expect, it, vi } from "vitest";
import { GroovenetClient } from "./client";

describe("GroovenetClient", () => {
  it("uses the typed read-only search endpoint and validates its response", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ hits: [{ track_id: "track-1", friend_id: 1, title: "Windowlicker", artist: "Aphex Twin", bpm: 120 }], estimatedTotalHits: 1, offset: 0, limit: 10, processingTimeMs: 4 })));
    const client = new GroovenetClient({ baseUrl: "http://myapp:3000/api", apiKey: "test-key" }, fetcher);
    const result = await client.searchTracks({ query: "Aphex Twin" });
    expect(result.hits[0]?.title).toBe("Windowlicker");
    expect(fetcher).toHaveBeenCalledWith(expect.objectContaining({ href: "http://myapp:3000/api/tracks/search?q=Aphex+Twin&limit=10" }), { headers: { Authorization: "Bearer test-key" } });
  });
});
