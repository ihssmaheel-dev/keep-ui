import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Keep UI site & docs smoke & accessibility", () => {
  test("home page loads cleanly, passes axe, and links directly to component docs", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-write", "clipboard-read"]);
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Components that make every change visible/i,
      }),
    ).toBeVisible();

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations).toEqual([]);

    await page.getByRole("button", { name: "v3 · Apply credit" }).click();
    await expect(page.getByText("SPRING15")).toBeVisible();

    // Verify Shiki syntax highlighting produced multiple distinct token colors on home page
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const spans = Array.from(document.querySelectorAll(".shiki code span[style*='--shiki']"));
          const colors = new Set(spans.map((el) => getComputedStyle(el).color));
          return colors.size;
        }),
      )
      .toBeGreaterThan(2);

    await page.getByRole("button", { name: "Copy ID" }).click();
    await expect(
      page.getByRole("button", { name: "Copied ID" }),
    ).toBeVisible();
  });

  test("docs components directory links directly in 1 click, and primitive + style tabs work", async ({
    page,
  }) => {
    await page.goto("/docs/components");
    await expect(
      page.getByRole("heading", { name: "Components", level: 1 }),
    ).toBeVisible();

    const dirAxe = await new AxeBuilder({ page }).analyze();
    expect(dirAxe.violations).toEqual([]);

    await page.getByRole("main").getByRole("link", { name: "Animated Diff" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/animated-diff$/);
    await expect(
      page.getByRole("heading", { name: "Animated Diff", level: 1 }),
    ).toBeVisible();

    // Switch primitive tabs (Base UI -> Radix UI -> UI SDK) and verify install command updates
    await expect(
      page.getByText(/animated-diff\.json/),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(
      page.getByText(/animated-diff-radix\.json/),
    ).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(
      page.getByText(/animated-diff-ui-sdk\.json/),
    ).toBeVisible();

    // Open style preset dropdown (Luma -> Lyra) and verify CSS tokens actually apply
    await page.getByRole("button", { name: /Style preset: Luma/i }).click();
    await page.getByRole("menuitemradio", { name: "Lyra" }).click();
    await expect(
      page.getByRole("button", { name: /Style preset: Lyra/i }),
    ).toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const stage = document.querySelector("[data-preview-style='lyra']");
          const card = stage?.querySelector('[role="region"]');
          const btn = stage?.querySelector("button");
          return {
            card: card ? getComputedStyle(card).borderRadius : null,
            btn: btn ? getComputedStyle(btn).borderRadius : null,
          };
        }),
      )
      .toEqual({ card: "0px", btn: "0px" });

    // Switch global site theme to light mode, wait for 250ms sidebar transition, and verify axe passes
    await page.evaluate(() => {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
    });
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const sidebar = document.querySelector("#nd-sidebar");
          return sidebar ? getComputedStyle(sidebar).backgroundColor : null;
        }),
      )
      .not.toBe("rgb(180, 180, 180)");
    await page.waitForTimeout(300);
    const lightDiffAxe = await new AxeBuilder({ page }).analyze();
    expect(lightDiffAxe.violations).toEqual([]);

    // Test Collapsible unchanged rows + Split mode across UI SDK variant
    await page.getByRole("button", { name: /1 unchanged/i }).click();
    await expect(
      page.getByText("billing.currency", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Split" }).click();
    await expect(page.getByText("Before", { exact: true })).toBeVisible();

    // Test Code tab switches to UI SDK source with Shiki syntax highlighting
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByText("@ui-sdk/react/collapsible")).toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const spans = Array.from(document.querySelectorAll(".shiki code span[style*='--shiki']"));
          const colors = new Set(spans.map((el) => getComputedStyle(el).color));
          return colors.size;
        }),
      )
      .toBeGreaterThan(2);
    await page.getByRole("tab", { name: "Preview" }).click();

    const diffAxe = await new AxeBuilder({ page }).analyze();
    expect(diffAxe.violations).toEqual([]);

    // Test Change Review Bar across variants + axe
    await page.goto("/docs/components/change-review-bar");
    await expect(
      page.getByRole("heading", { name: "Change Review Bar", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/change-review-bar-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/change-review-bar-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/change-review-bar\.json/)).toBeVisible();
    const reviewBarAxe = await new AxeBuilder({ page }).analyze();
    expect(reviewBarAxe.violations).toEqual([]);

    // Test History Scrubber across variants + axe
    await page.goto("/docs/components/history-scrubber");
    await expect(
      page.getByRole("heading", { name: "History Scrubber", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/history-scrubber-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/history-scrubber-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/history-scrubber\.json/)).toBeVisible();
    const historyScrubberAxe = await new AxeBuilder({ page }).analyze();
    expect(historyScrubberAxe.violations).toEqual([]);

    // Test Undo Dock across variants + axe
    await page.goto("/docs/components/undo-dock");
    await expect(
      page.getByRole("heading", { name: "Undo Dock", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/undo-dock-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/undo-dock-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/undo-dock\.json/)).toBeVisible();
    const undoDockAxe = await new AxeBuilder({ page }).analyze();
    expect(undoDockAxe.violations).toEqual([]);

    // Test Draft Recovery across variants + preview + restore + axe
    await page.goto("/docs/components/draft-recovery");
    await expect(
      page.getByRole("heading", { name: "Draft Recovery", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/draft-recovery-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/draft-recovery-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/draft-recovery\.json/)).toBeVisible();
    const draftRecoveryAxe = await new AxeBuilder({ page }).analyze();
    expect(draftRecoveryAxe.violations).toEqual([]);
  });

  test("safety, preview, and batch component doc pages switch variants and pass axe", async ({
    page,
  }) => {
    // Test Why Disabled across variants + axe
    await page.goto("/docs/components/why-disabled");
    await expect(
      page.getByRole("heading", { name: "Why Disabled", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/why-disabled-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/why-disabled-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/why-disabled\.json/)).toBeVisible();
    const whyDisabledAxe = await new AxeBuilder({ page }).analyze();
    expect(whyDisabledAxe.violations).toEqual([]);

    // Test What-If Field across variants + axe
    await page.goto("/docs/components/what-if-field");
    await expect(
      page.getByRole("heading", { name: "What-If Field", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/what-if-field-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/what-if-field-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/what-if-field\.json/)).toBeVisible();
    const whatIfAxe = await new AxeBuilder({ page }).analyze();
    expect(whatIfAxe.violations).toEqual([]);

    // Test Task Island across variants + axe
    await page.goto("/docs/components/task-island");
    await expect(
      page.getByRole("heading", { name: "Task Island", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/task-island-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/task-island-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/task-island\.json/)).toBeVisible();
    const taskIslandAxe = await new AxeBuilder({ page }).analyze();
    expect(taskIslandAxe.violations).toEqual([]);

    // Test Repeat My Edit across variants + axe
    await page.goto("/docs/components/repeat-my-edit");
    await expect(
      page.getByRole("heading", { name: "Repeat My Edit", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/repeat-my-edit-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/repeat-my-edit-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/repeat-my-edit\.json/)).toBeVisible();
    const repeatAxe = await new AxeBuilder({ page }).analyze();
    expect(repeatAxe.violations).toEqual([]);

    // Test Paste to Form across variants + axe
    await page.goto("/docs/components/paste-to-form");
    await expect(
      page.getByRole("heading", { name: "Paste to Form", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/paste-to-form-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/paste-to-form-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/paste-to-form\.json/)).toBeVisible();
    const pasteAxe = await new AxeBuilder({ page }).analyze();
    expect(pasteAxe.violations).toEqual([]);
  });

  test("copy-button docs, search dialog, and manual install switch work", async ({
    page,
    request,
  }) => {
    // Test Copy Button across Base UI, Radix UI, UI SDK + Ctrl+K search
    await page.goto("/docs/components/copy-button");
    await expect(
      page.getByRole("heading", { name: "Copy Button", level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Props" })).toBeVisible();

    await page.getByRole("tab", { name: "Radix UI" }).click();
    await expect(page.getByText(/copy-button-radix\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "UI SDK" }).click();
    await expect(page.getByText(/copy-button-ui-sdk\.json/)).toBeVisible();
    await page.getByRole("tab", { name: "Base UI" }).click();
    await expect(page.getByText(/copy-button\.json/).first()).toBeVisible();

    await page.keyboard.press("Control+k");
    const searchBox = page.locator("input[placeholder*='Search']").last();
    await expect(searchBox).toBeVisible();
    await searchBox.fill("Animated");
    await expect(
      page.getByRole("dialog").getByText("Animated Diff").first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Error" }).click();
    await expect(
      page.getByRole("button", { name: "Copy failed" }).first(),
    ).toBeVisible();

    await page.getByRole("button", { name: "Reset demo" }).click();
    await expect(
      page.getByRole("button", { name: "Copy ID" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Manual" }).click();
    await expect(page.getByText(/Install dependencies/i)).toBeVisible();

    const mdxRes = await request.get("/llms.mdx/components/copy-button");
    expect(mdxRes.status()).toBe(200);
    expect(await mdxRes.text()).toContain("CopyButton");

    const docAxe = await new AxeBuilder({ page }).analyze();
    expect(docAxe.violations).toEqual([]);
  });

  test("changelog and utilities pages render cleanly", async ({ page }) => {
    await page.goto("/docs/changelog");
    await expect(
      page.getByRole("heading", { name: "Changelog", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /Animated Diff and Copy Button Polish/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Change Review Bar/i }),
    ).toBeVisible();
    const changelogAxe = await new AxeBuilder({ page }).analyze();
    expect(changelogAxe.violations).toEqual([]);

    await page.goto("/docs/utilities");
    await expect(
      page.getByRole("heading", { name: "Utilities", level: 1 }),
    ).toBeVisible();
    await page
      .locator("#nd-page")
      .getByRole("link", { name: /Diff Engine/i })
      .click();
    await expect(
      page.getByRole("heading", { name: "Diff Engine", level: 1 }),
    ).toBeVisible();
  });

  test("fits cleanly at 320px viewport without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test("serves registry JSON variants, llms.txt, sitemap, and custom 404", async ({
    request,
    page,
  }) => {
    const registryRes = await request.get("/r/registry.json");
    expect(registryRes.status()).toBe(200);
    const registry = await registryRes.json();
    expect(registry.name).toBe("keep-ui");
    expect(registry.items.map((i: { name: string }) => i.name)).toEqual(
      expect.arrayContaining([
        "animated-diff",
        "animated-diff-radix",
        "animated-diff-ui-sdk",
        "change-review-bar",
        "change-review-bar-radix",
        "change-review-bar-ui-sdk",
        "history-scrubber",
        "history-scrubber-radix",
        "history-scrubber-ui-sdk",
        "undo-dock",
        "undo-dock-radix",
        "undo-dock-ui-sdk",
        "draft-recovery",
        "draft-recovery-radix",
        "draft-recovery-ui-sdk",
        "why-disabled",
        "why-disabled-radix",
        "why-disabled-ui-sdk",
        "what-if-field",
        "what-if-field-radix",
        "what-if-field-ui-sdk",
        "task-island",
        "task-island-radix",
        "task-island-ui-sdk",
        "repeat-my-edit",
        "repeat-my-edit-radix",
        "repeat-my-edit-ui-sdk",
        "paste-to-form",
        "paste-to-form-radix",
        "paste-to-form-ui-sdk",
        "copy-button",
        "copy-button-radix",
        "copy-button-ui-sdk",
      ]),
    );

    for (const item of [
      "animated-diff",
      "animated-diff-radix",
      "animated-diff-ui-sdk",
      "change-review-bar",
      "change-review-bar-radix",
      "change-review-bar-ui-sdk",
      "history-scrubber",
      "history-scrubber-radix",
      "history-scrubber-ui-sdk",
      "undo-dock",
      "undo-dock-radix",
      "undo-dock-ui-sdk",
      "draft-recovery",
      "draft-recovery-radix",
      "draft-recovery-ui-sdk",
      "why-disabled",
      "why-disabled-radix",
      "why-disabled-ui-sdk",
      "what-if-field",
      "what-if-field-radix",
      "what-if-field-ui-sdk",
      "task-island",
      "task-island-radix",
      "task-island-ui-sdk",
      "repeat-my-edit",
      "repeat-my-edit-radix",
      "repeat-my-edit-ui-sdk",
      "paste-to-form",
      "paste-to-form-radix",
      "paste-to-form-ui-sdk",
      "copy-button",
      "copy-button-radix",
      "copy-button-ui-sdk",
    ]) {
      const res = await request.get(`/r/${item}.json`);
      expect(res.status()).toBe(200);
    }

    const llmsRes = await request.get("/llms.txt");
    expect(llmsRes.status()).toBe(200);
    expect(await llmsRes.text()).toContain("Keep UI");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Sitemap:");

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name).toBe("Keep UI");

    const notFoundRes = await page.goto("/this-page-does-not-exist");
    expect(notFoundRes?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
