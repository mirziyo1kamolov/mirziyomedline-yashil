import { describe, expect, it } from "vitest";
import { activeVideos, youtubeEmbed, youtubeId } from "./video";

describe("Admin videos", () => {
  it("plays a saved YouTube Shorts link as an embedded video", () => {
    expect(youtubeEmbed("https://www.youtube.com/shorts/abcdefghijk?feature=share")).toBe("https://www.youtube.com/embed/abcdefghijk?playsinline=1");
  });
  it("supports watch and shared YouTube links", () => {
    expect(youtubeId("https://youtu.be/abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeId("https://www.youtube.com/watch?v=abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeId("https://notyoutube.com/watch?v=abcdefghijk")).toBeUndefined();
  });
  it("shows only active advertisement videos in saved order", () => {
    const rows = [
      { kind: "ad_video", sort: 2, data: { title: "second", url: "https://example.com/2.mp4" } },
      { kind: "ad_video", sort: 1, data: { title: "first", url: "https://example.com/1.mp4", active: true } },
      { kind: "ad_video", sort: 0, data: { title: "hidden", url: "https://example.com/h.mp4", active: false } },
      { kind: "bg_video", sort: 0, data: { title: "background", url: "https://example.com/b.mp4" } },
    ];
    expect(activeVideos(rows, "ad_video").map((v) => v.title)).toEqual(["first", "second"]);
    expect(activeVideos([], "ad_video")).toEqual([]);
  });
});