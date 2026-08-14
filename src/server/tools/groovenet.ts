import { searchGroovenetTracksInput, type GroovenetClient, type GroovenetTrackSearch } from "@/server/groovenet/client";
import type { ToolDefinition } from "./contracts";

export function searchGroovenetTracksTool(client: Pick<GroovenetClient, "searchTracks">): ToolDefinition<typeof searchGroovenetTracksInput, GroovenetTrackSearch> {
  return {
    name: "searchGroovenetTracks",
    description: "Search the PVR Groovenet music collection.",
    input: searchGroovenetTracksInput,
    approvalPolicy: "automatic",
    execute: (raw) => client.searchTracks(searchGroovenetTracksInput.parse(raw)),
  };
}

export function formatGroovenetTrackSearch(result: GroovenetTrackSearch) {
  if (result.hits.length === 0) return "No Groovenet tracks found.";
  const tracks = result.hits.map((track) => {
    const details = [track.artist, track.title].filter(Boolean).join(" — ") || track.track_id;
    const metadata = [track.album, track.bpm ? `${track.bpm} BPM` : undefined, track.key].filter(Boolean).join(" · ");
    return `• ${details}${metadata ? ` (${metadata})` : ""}`;
  });
  return `Found ${result.estimatedTotalHits} Groovenet track${result.estimatedTotalHits === 1 ? "" : "s"}.\n\n${tracks.join("\n")}`;
}
