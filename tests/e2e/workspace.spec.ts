import { expect, test } from "@playwright/test";

test("manages workspace workflow sidebar and writing project state", async ({
  page,
}) => {
  await page.goto("/workspace?new=1");

  await expect(page.getByText("Goose Workspace").first()).toBeVisible();
  await expect(page).toHaveURL(/\/workspace\?id=/);

  const projectUrl = page.url();
  const flushedTitle = `Autosave ${Date.now()}`;
  await page.locator("header input").first().fill(flushedTitle);
  await page
    .getByPlaceholder(/在这里写正文|Write the manuscript here/)
    .fill("A quiet goose opens the cabinet and finds a map written in steam.");
  await page
    .getByRole("navigation")
    .first()
    .getByRole("link", { name: /^首页$|^Home$/ })
    .click();
  await page.goto(projectUrl);
  await expect(page.locator("header input").first()).toHaveValue(flushedTitle);

  await page.getByLabel(/新增章节|Add chapter/).click();
  await page.getByLabel(/复制章节|Duplicate chapter/).first().click();
  await page.getByLabel(/下移章节|Move chapter down/).first().click();
  await page.getByLabel(/删除章节|Delete chapter/).first().click();

  await expect(page.getByText("Workflow Sidebar")).toBeVisible();
  await page.getByLabel(/文体|Genre/).selectOption("novel");
  await page
    .getByRole("textbox", { name: /目标读者|Audience/ })
    .fill("curious readers");
  await page
    .getByRole("textbox", { name: /写作目标|Writing Goal/ })
    .fill("help readers understand how the moving library works");
  await page
    .getByRole("textbox", { name: /语气|Tone/ })
    .fill("warm, precise, quietly strange");
  await page.getByLabel(/新增参考素材|Add reference/).click();
  await page.getByRole("textbox", { name: /来源链接|Source URL/ }).fill("https://example.com/library");

  await page.getByRole("tab", { name: /^写作$|^Write$/ }).click();
  await page
    .getByRole("textbox", { name: /章节摘要|Chapter Summary/ })
    .first()
    .fill("The map reveals a library that moves between rooms.");
  await page
    .getByRole("textbox", { name: /世界笔记|World Notes/ })
    .fill("The library only moves when no one is watching.");
  await page
    .getByRole("textbox", { name: /作者声音记忆|Author Voice Memory/ })
    .fill("Specific, tactile, and slightly amused.");
  await expect(page.getByText(/章节健康|Chapter Health/)).toBeVisible();

  await page.getByRole("tab", { name: /^检查$|^Review$/ }).click();
  await page.locator('[data-action-id="run-style-review"]').click();
  await expect(
    page.getByText(/请先在设置里配置并启用 API Profile|Set up and activate an API profile/)
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /检查报告|Review Reports/ })
  ).toBeVisible();

  await page.getByRole("tab", { name: /^出版$|^Publish$/ }).click();
  await page
    .getByRole("textbox", { name: /图书描述|Book Description/ })
    .fill("A small book about a moving library.");
  await expect(
    page.locator("h3").filter({ hasText: /出版包|Publishing Package/ }).first()
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /导出图书|Export Book/ }).last()
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /导出图书|Export Book/ }).last().click();
  await downloadPromise;
  await expect(
    page.getByText(/导出图书: 图书已按当前格式导出|Export Book: The book was exported/)
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /发布版本|Publish Edition/ }).last()
  ).toBeVisible();

  await page.getByRole("button", { name: /创建快照|Create Snapshot/ }).click();
  await expect(page.getByRole("button", { name: /快照 1|Snapshot 1/ })).toBeVisible();
});
