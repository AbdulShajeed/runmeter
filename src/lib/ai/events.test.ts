import { describe, expect, it } from "vitest";
import { encodeEvent, parseEventLine, type SendEvent } from "./events";

describe("event lines", () => {
  const events: SendEvent[] = [
    { type: "text", text: "Hello\nworld" },
    { type: "usage", inputTokens: 12, outputTokens: 34 },
    { type: "error", message: "Nope" },
  ];

  it("round-trips every event type, one per line", () => {
    for (const event of events) {
      const line = encodeEvent(event);
      expect(line.endsWith("\n")).toBe(true);
      expect(line.trimEnd()).not.toContain("\n");
      expect(parseEventLine(line)).toEqual(event);
    }
  });

  it("ignores blank lines, junk and unknown event types", () => {
    expect(parseEventLine("")).toBeNull();
    expect(parseEventLine("not json")).toBeNull();
    expect(parseEventLine('{"type":"mystery"}')).toBeNull();
  });

  it("rejects usage events with missing or negative counts", () => {
    expect(parseEventLine('{"type":"usage","inputTokens":5}')).toBeNull();
    expect(parseEventLine('{"type":"usage","inputTokens":-1,"outputTokens":2}')).toBeNull();
    expect(parseEventLine('{"type":"usage","inputTokens":"5","outputTokens":2}')).toBeNull();
  });
});
