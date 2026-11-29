import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { callbackAllowed, sendDelivery } from "./assistant-events";

const bytes = Buffer.alloc(32, 7);
const job = {
  subscription: "synthetic-sub",
  url: "https://chatgpt.com/example",
  secret: "whsec_" + bytes.toString("base64"),
  eventId: "stable-id",
  reminder: "due-id",
  towerId: "tower-id",
  timestamp: "2026-11-29T00:00:00Z",
};
describe("private reminder delivery", () => {
  it("restricts hosts and blocks redirects", async () => {
    for (const url of [
      "http://chatgpt.com/test",
      "https://user@chatgpt.com/test",
      "https://chatgpt.com.evil.test",
      "https://127.0.0.1/test",
      "https://chatgpt.com:444/test",
    ])
      expect(callbackAllowed(url)).toBe(false);
    const transport = vi.fn(async () => new Response(null, { status: 302 }));
    expect(await sendDelivery(job, transport)).toBe(false);
    expect(transport).toHaveBeenCalledWith(job.url, expect.objectContaining({ redirect: "error" }));
    expect(await sendDelivery({ ...job, url: "https://elsewhere.example" }, transport)).toBe(false);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("signs the exact envelope and only sends identifiers", async () => {
    expect(
      await sendDelivery(job, async (_, init) => {
        const h = new Headers(init?.headers),
          body = String(init?.body);
        expect(JSON.parse(body)).toEqual({
          eventId: job.eventId,
          name: "tower.checkin_due",
          timestamp: job.timestamp,
          data: { reminderId: job.reminder, towerId: job.towerId },
          cursor: null,
        });
        expect(h.get("webhook-signature")).toBe(
          "v1," +
            createHmac("sha256", bytes)
              .update([job.eventId, h.get("webhook-timestamp"), body].join("."))
              .digest("base64"),
        );
        return new Response(null, { status: 204 });
      }),
    ).toBe(true);
  });
  it("requires the receiver to echo a fresh challenge", async () => {
    const verify = { ...job, reminder: "verification" };
    expect(
      await sendDelivery(verify, async (_, init) =>
        Response.json({ challenge: JSON.parse(String(init?.body)).challenge }),
      ),
    ).toBe(true);
    expect(await sendDelivery(verify, async () => Response.json({ challenge: "wrong" }))).toBe(
      false,
    );
  });
});
