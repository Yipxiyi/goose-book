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

  await page.getByRole("button", { name: /创建快照|Create Snapshot/ }).click();
  await expect(page.getByText(/快照 1|Snapshot 1/)).toBeVisible();
});
