import { readJsonBody } from "@/lib/server/requestGuards";

describe("requestGuards", () => {
  it("reads JSON bodies under the configured byte limit", async () => {
    const request = new Request("https://example.com/api", {
      method: "POST",
      body: JSON.stringify({ ok: true }),
    });

    await expect(readJsonBody<{ ok: boolean }>(request, 64)).resolves.toEqual({
      ok: true,
    });
  });

  it("rejects JSON bodies over the configured byte limit", async () => {
    const request = new Request("https://example.com/api", {
      method: "POST",
      body: JSON.stringify({ value: "x".repeat(128) }),
    });

    await expect(readJsonBody(request, 32)).rejects.toThrow(
      "Request body is too large."
    );
  });
});
