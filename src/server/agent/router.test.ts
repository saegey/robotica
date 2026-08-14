import { describe, expect, it } from "vitest";
import { extractGroovenetSearchQuery, routeIntent } from "./router";
describe("routeIntent", () => {
  it("routes explicit website changes", () => expect(routeIntent("Make a website change: add an event")).toBe("website_change"));
  it("routes clearly repository-focused changes", () => expect(routeIntent("Add a PVR Assistant test comment to the site README")).toBe("website_change"));
  it("routes Groovenet searches without confusing them with website work", () => {
    expect(routeIntent("Search Groovenet tracks for Aphex Twin")).toBe("groovenet_track_search");
    expect(extractGroovenetSearchQuery("Search Groovenet tracks for Aphex Twin")).toBe("Aphex Twin");
  });
  it("does not invent future tools", () => expect(routeIntent("Send an invoice to Moonlight Records")).toBe("unsupported"));
});
