import { POST } from "@/app/api/sync/magic-link/route";
import { requestMagicLink } from "@/lib/services/supabaseSync";

vi.mock("@/lib/services/supabaseSync", () => ({
  requestMagicLink: vi.fn(),
}));

const mockedRequestMagicLink = vi.mocked(requestMagicLink);

function buildRequest(body: unknown): Request {
  return new Request("https://goose-book.pages.dev/api/sync/magic-link", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/sync/magic-link", () => {
  beforeEach(() => {
    mockedRequestMagicLink.mockReset();
  });

  it("rejects invalid email addresses", async () => {
    const response = await POST(
      buildRequest({
        email: "not-an-email",
        redirectTo: "https://goose-book.pages.dev/profile?sync=callback",
      })
    );

    await expect(response.json()).resolves.toEqual({
      error: "Enter a valid email address.",
    });
    expect(response.status).toBe(400);
    expect(mockedRequestMagicLink).not.toHaveBeenCalled();
  });

  it("rejects redirect URLs outside the request origin", async () => {
    const response = await POST(
      buildRequest({
        email: "reader@example.com",
        redirectTo: "https://evil.example/profile?sync=callback",
      })
    );

    await expect(response.json()).resolves.toEqual({
      error: "Invalid sign-in redirect.",
    });
    expect(response.status).toBe(400);
    expect(mockedRequestMagicLink).not.toHaveBeenCalled();
  });

  it("sends a magic link through the hosted sync service", async () => {
    mockedRequestMagicLink.mockResolvedValueOnce(undefined);

    const response = await POST(
      buildRequest({
        email: "reader@example.com",
        redirectTo: "https://goose-book.pages.dev/profile?sync=callback",
      })
    );

    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(response.status).toBe(200);
    expect(mockedRequestMagicLink).toHaveBeenCalledWith(
      expect.objectContaining({
        projectUrl: "https://lnsnhrpgtlqjtvqhmhic.supabase.co",
        tableName: "user_snapshots",
      }),
      "reader@example.com",
      "https://goose-book.pages.dev/profile?sync=callback"
    );
  });

  it("accepts relative profile redirects", async () => {
    mockedRequestMagicLink.mockResolvedValueOnce(undefined);

    const response = await POST(
      buildRequest({
        email: "reader@example.com",
        redirectTo: "/profile?sync=callback",
      })
    );

    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(response.status).toBe(200);
    expect(mockedRequestMagicLink).toHaveBeenCalledWith(
      expect.anything(),
      "reader@example.com",
      "https://goose-book.pages.dev/profile?sync=callback"
    );
  });

  it("maps empty Supabase auth errors to a readable delivery message", async () => {
    mockedRequestMagicLink.mockRejectedValueOnce(new Error("{}"));

    const response = await POST(
      buildRequest({
        email: "reader@example.com",
        redirectTo: "/profile?sync=callback",
      })
    );

    await expect(response.json()).resolves.toEqual({
      error:
        "Official cloud sync email delivery is temporarily unavailable. Local data remains available on this device.",
    });
    expect(response.status).toBe(502);
  });

  it("maps Supabase default SMTP authorization failures to a readable delivery message", async () => {
    mockedRequestMagicLink.mockRejectedValueOnce(
      new Error("Email address not authorized")
    );

    const response = await POST(
      buildRequest({
        email: "reader@example.com",
        redirectTo: "/profile?sync=callback",
      })
    );

    await expect(response.json()).resolves.toEqual({
      error:
        "Official cloud sync email delivery is temporarily unavailable. Local data remains available on this device.",
    });
    expect(response.status).toBe(502);
  });
});
