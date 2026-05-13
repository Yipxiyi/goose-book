import { expect, test } from "@playwright/test";

function mockOpenAIResponse(body: string) {
  return {
    status: 200,
    contentType: "application/json",
    body,
  };
}

test.beforeEach(async ({ page }) => {
  await page.route("https://api.openai.com/v1/chat/completions", async (route) => {
    const payload = JSON.parse(route.request().postData() ?? "{}");
    const serializedMessages = JSON.stringify(payload.messages ?? []);

    if (payload.stream) {
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: [
          'data: {"choices":[{"delta":{"content":"# 隧道是怎么挖的？\\n\\n工人会先测量地层，再分段挖掘，并用支护结构保证安全。\\n\\n---\\n\\n## 好奇链接\\n- 地铁为什么要通风(地下空气流动很有趣)"}}]}\n\n',
          'data: {"usage":{"prompt_tokens":24,"completion_tokens":36}}\n\n',
          "data: [DONE]\n\n",
        ].join(""),
      });
      return;
    }

    if (
      serializedMessages.includes("分析以下问题的复杂度") ||
      serializedMessages.includes("Analyze the complexity")
    ) {
      await route.fulfill(
        mockOpenAIResponse(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: '{"suggestedLayer":2,"reason":"快速了解"}',
                },
              },
            ],
            usage: {
              prompt_tokens: 12,
              completion_tokens: 8,
            },
          })
        )
      );
      return;
    }

    if (
      serializedMessages.includes("生成 3 个自然延伸的好奇话题") ||
      serializedMessages.includes("generate 3 naturally extending curiosity topics")
    ) {
      await route.fulfill(
        mockOpenAIResponse(
          JSON.stringify({
            choices: [
              {
                message: {
                  content:
                    '{"links":[{"topic":"盾构机为什么不会迷路","linkText":"继续看挖掘定位系统","relationType":"mechanism"}]}',
                },
              },
            ],
            usage: {
              prompt_tokens: 10,
              completion_tokens: 16,
            },
          })
        )
      );
      return;
    }

    await route.fulfill(
      mockOpenAIResponse(
        JSON.stringify({
          choices: [
            {
              message: {
                content: "ok",
              },
            },
          ],
          usage: {
            prompt_tokens: 4,
            completion_tokens: 2,
          },
        })
      )
    );
  });
});

test("renders GooseHub chrome in Chinese by default", async ({ page }) => {
  await page.goto("/goosehub");
  await expect(
    page.getByRole("heading", { name: "向世界分享你的创作" })
  ).toBeVisible();
  await expect(
    page.getByPlaceholder("搜索标题、作者、标签或文体...")
  ).toBeVisible();
});

test("configures an API profile, generates a story, shares it, opens the public share page, and exports markdown", async ({
  page,
}) => {
  await page.goto("/settings#api");

  await page.getByRole("button", { name: /新增 Profile|Add Profile/ }).click();
  await page.getByLabel("Profile 名称").fill("E2E Profile");
  await page.getByRole("textbox", { name: "API Key" }).fill("test-key");
  await page.getByRole("button", { name: "测试连接" }).click();
  await expect(page.getByText("连接成功")).toBeVisible();
  await page.getByRole("button", { name: /保存 Profile|Save Profile/ }).click();

  await page
    .getByRole("navigation")
    .first()
    .getByRole("link", { name: /^探索$|^Explore$/ })
    .click();
  await page.getByPlaceholder(/输入问题|Enter a question/).fill("隧道是怎么挖的？");
  await page
    .getByRole("button", {
      name: /自动评估并生成故事|Auto-pick and generate|生成故事|Generate Story/,
    })
    .click();

  await expect(page).toHaveURL(/\/reader\?id=/);
  const readerUrl = page.url();
  await expect(
    page.getByRole("heading", { name: "隧道是怎么挖的？" }).first()
  ).toBeVisible();

  await page.getByRole("button", { name: /发布|Share|Publish/ }).click();
  await page
    .getByRole("button", { name: /发布分享页|Publish share page/ })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel(/可见性|Visibility/)
    .selectOption("public");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /发布|Publish/ })
    .click();
  const shareLink = page.locator("text=/\\/share\\//").first();
  await expect(shareLink).toBeVisible();
  const shareHrefText = await shareLink.textContent();
  const sharePath = shareHrefText?.match(/\/share\/[a-z0-9-]+/i)?.[0];
  expect(sharePath).toBeTruthy();
  await page.goto(sharePath!);
  await expect(
    page.getByRole("heading", { name: "隧道是怎么挖的？" }).first()
  ).toBeVisible();
  await page.goto("/goosehub");
  await expect(
    page.getByRole("heading", { name: "向世界分享你的创作" })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "隧道是怎么挖的？" }).first()
  ).toBeVisible();
  await page.goto(readerUrl);

  const downloadPromise = page.waitForEvent("download");
  await page.getByTitle(/导出|Export/).click();
  await page.getByText(/Markdown/).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain(".md");
});
