import { validatePublicUrl } from "@/lib/server/urlSafety";

describe("validatePublicUrl", () => {
  it("accepts public http and https urls", () => {
    expect(validatePublicUrl("https://example.com/article").ok).toBe(true);
    expect(validatePublicUrl("http://news.example.org/post").ok).toBe(true);
  });

  it("rejects obvious private network urls", () => {
    expect(validatePublicUrl("http://localhost:3000").ok).toBe(false);
    expect(validatePublicUrl("http://app.localhost:3000").ok).toBe(false);
    expect(validatePublicUrl("http://127.0.0.1/test").ok).toBe(false);
    expect(validatePublicUrl("http://100.64.0.1/test").ok).toBe(false);
    expect(validatePublicUrl("http://192.168.1.2/test").ok).toBe(false);
    expect(validatePublicUrl("http://[::1]/test").ok).toBe(false);
    expect(validatePublicUrl("http://[fd00::1]/test").ok).toBe(false);
    expect(validatePublicUrl("ftp://example.com/file").ok).toBe(false);
  });
});
