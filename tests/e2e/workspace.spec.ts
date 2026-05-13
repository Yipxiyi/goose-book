import { expect, test } from "@playwright/test";

test("manages workspace chapters, memory panels, graph, and snapshots", async ({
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

  await page.getByRole("tab", { name: /^规划$|^Plan$/ }).click();
  await page.getByLabel(/文体|Genre/).selectOption("novel");
  await page.getByRole("textbox", { name: /目标读者|Target Reader/ }).fill("curious readers");
  await page.getByRole("textbox", { name: /写作目标|Writing Goal/ }).fill("help readers understand how the moving library works");
  await page.getByLabel(/新增参考素材|Add reference/).click();
  await page.getByRole("textbox", { name: /来源链接|Source URL/ }).fill("https://example.com/library");

  await page.getByRole("tab", { name: /^世界$|^World$/ }).click();
  await page.getByLabel(/新增角色|Add character/).click();
  await expect(page.getByRole("textbox", { name: /姓名|Name/ })).toHaveValue(
    /未命名角色|Unnamed Character/
  );
  await page.getByRole("textbox", { name: /动机|Motivations/ }).fill("wants truth");
  await page.getByRole("textbox", { name: /缺陷|Flaws/ }).fill("trusts too fast");
  await page
    .getByRole("textbox", { name: /人物弧光|Character arc/ })
    .fill("learns restraint");
  await expect(page.getByRole("textbox", { name: /动机|Motivations/ })).toHaveValue(
    "wants truth"
  );
  await expect(page.getByRole("textbox", { name: /缺陷|Flaws/ })).toHaveValue(
    "trusts too fast"
  );
  await expect(
    page.getByRole("textbox", { name: /人物弧光|Character arc/ })
  ).toHaveValue("learns restraint");

  await page.getByLabel(/新增设定|Add lore/).click();
  await expect(page.getByRole("textbox", { name: /标题|Title/ })).toHaveValue(
    /新设定|New Lore/
  );

  await expect(page.getByText("Story Graph")).toBeVisible();
  await expect(page.getByText(/节点|Nodes/)).toBeVisible();
  await expect(page.getByText(/结构分析|Structure Signals/)).toBeVisible();

  await page.getByRole("tab", { name: /^检查$|^Review$/ }).click();
  await page.getByRole("button", { name: /出版检查|Publishing Pass/ }).click();
  await expect(page.getByText(/检查报告|Review Reports/)).toBeVisible();
  await page.getByRole("button", { name: /标记已处理|Apply/ }).first().click();

  await page.getByRole("tab", { name: /^出版$|^Publish$/ }).click();
  await page.getByRole("textbox", { name: /图书描述|Book Description/ }).fill("A small book about a moving library.");
  await expect(page.getByText(/Publishing Preparation|出版准备/)).toBeVisible();

  await page.getByRole("tab", { name: /^技能$|^Skills$/ }).click();
  await page.getByRole("button", { name: /人味润色|Humanize Prose/ }).click();
  await expect(
    page.getByText(/请先在设置里配置并启用 API Profile|Set up and activate an API profile/)
  ).toBeVisible();

  await page.getByRole("tab", { name: /^版本$|^Versions$/ }).click();
  await page.getByRole("button", { name: /创建快照|Create Snapshot/ }).click();
  await expect(
    page.getByRole("button", { name: /快照 1|Snapshot 1/ })
  ).toBeVisible();
  await page
    .getByPlaceholder(/在这里写正文|Write the manuscript here/)
    .fill("A quiet goose opens the cabinet and finds a map written in steam.\n\nThe map points to a room that has not been built yet.");
  await expect(page.getByText(/字数差|Words delta/)).toBeVisible();
  await expect(page.getByText(/变化章节|Changed chapters/)).toBeVisible();

  await expect(
    page.getByRole("button", { name: /导出图书|Export Book/ })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /发布版本|Publish Edition/ })
  ).toBeVisible();
});
