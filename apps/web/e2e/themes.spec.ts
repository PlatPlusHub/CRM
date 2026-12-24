import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { expectAccessible, signIn } from "./support";

// G28: the theme and the lighting, two choices apart from each other, and the guide behind Help.
const THEMES = ["fluent", "glass", "material", "graphite"] as const;
const LIGHTINGS = ["light", "dark", "dim", "contrast"] as const;
const shown = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });

async function asEmployee(page: Page, locale: "en" | "ar") {
  await signIn(page, locale, accountEmail(test.info().project.name, "employee"), (locale === "ar" ? ar : en).SignIn);
  await expect(page).toHaveURL(new RegExp(`/${locale}/app$`));
}

/** The colours the page itself resolves: what a token stands for depends on both choices. */
const token = (page: Page, name: string) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

test("the theme and the lighting are chosen apart, and both outlive a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await asEmployee(page, "en");
  const html = page.locator("html");
  await expect(html).not.toHaveAttribute("data-theme");
  await shown(page, "theme-toggle").click();
  await expect(shown(page, "theme-fluent")).toHaveAttribute("aria-checked", "true");
  await shown(page, "theme-glass").click();
  await expect(html).toHaveAttribute("data-theme", "glass");
  await expect(html).toHaveClass(/\blight\b/);
  await shown(page, "lighting-dark").click();
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(html).toHaveAttribute("data-theme", "glass");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "glass");
  await expect(html).toHaveClass(/\bdark\b/);

  await page.goto("/en/app/settings");
  await expect(shown(page, "appearance-glass")).toHaveAttribute("aria-pressed", "true");
  await expect(shown(page, "appearance-dark")).toHaveAttribute("aria-pressed", "true");
  await shown(page, "appearance-fluent").click();
  await expect(html).not.toHaveAttribute("data-theme");
  await expect(html).toHaveClass(/\bdark\b/);
});

// One test per theme: sixteen axe scans in one test outran its 60 s budget once under a full run (66 s against 41-44 s).
for (const theme of THEMES) {
  test(`the ${theme} theme is readable in every lighting`, async ({ page }) => {
    await asEmployee(page, "en");
    const html = page.locator("html");
    for (const lighting of LIGHTINGS) {
      await page.evaluate(([t, l]) => {
        localStorage.setItem("orvion.theme", t);
        localStorage.setItem("theme", l);
      }, [theme, lighting] as const);
      await page.goto("/en/app/leads");
      await expect(shown(page, "theme-toggle")).toBeVisible();
      await expect(html).toHaveClass(new RegExp(`\\b${lighting}\\b`));
      if (theme === "fluent") await expect(html).not.toHaveAttribute("data-theme");
      else await expect(html).toHaveAttribute("data-theme", theme);
      await expectAccessible(page);
    }
  });
}

test("high contrast looks the same in every theme, and each theme lights differently", async ({ page }) => {
  await asEmployee(page, "en");
  const html = page.locator("html");
  const contrast = new Set<string>();
  const light = new Set<string>();
  for (const theme of THEMES) {
    for (const lighting of ["light", "contrast"] as const) {
      await page.evaluate(([t, l]) => {
        localStorage.setItem("orvion.theme", t);
        localStorage.setItem("theme", l);
      }, [theme, lighting] as const);
      await page.goto("/en/app/leads");
      await expect(html).toHaveClass(new RegExp(`\\b${lighting}\\b`));
      if (lighting === "contrast") contrast.add(await token(page, "--primary"));
      else light.add(`${await token(page, "--canvas")} ${await token(page, "--primary")}`);
    }
  }
  expect(contrast.size).toBe(1);
  expect(light.size).toBe(THEMES.length);
});

// Owner 2026-12-18: no two themes may look alike. Seven things a person sees at once; any two themes share at most three.
test("each theme is its own design language, not a recolour", async ({ page }) => {
  await asEmployee(page, "en");
  const prints: Record<string, string[]> = {};
  for (const theme of THEMES) {
    await page.evaluate((t) => {
      localStorage.setItem("orvion.theme", t);
      localStorage.setItem("theme", "light");
    }, theme);
    await page.goto("/en/app/leads");
    await expect(shown(page, "theme-toggle")).toBeVisible();
    prints[theme] = await page.evaluate(() => {
      const host = document.querySelector("main") ?? document.body;
      const card = host.appendChild(document.createElement("div"));
      card.className = "surface";
      const row = host.appendChild(document.createElement("div"));
      row.className = "surface-row";
      row.textContent = "probe";
      const button = document.querySelector('[data-slot="button"]:not(.rounded-full)');
      const c = getComputedStyle(card);
      const alpha = /\/\s*([\d.]+)\)$/.exec(c.backgroundColor)?.[1] ?? /rgba\([^)]*,\s*([\d.]+)\)$/.exec(c.backgroundColor)?.[1] ?? "1";
      const b = button ? getComputedStyle(button) : null;
      const values = [
        getComputedStyle(document.body).fontFamily,
        c.borderTopLeftRadius,
        alpha,
        c.boxShadow,
        b?.borderTopLeftRadius ?? "none",
        b?.transitionTimingFunction ?? "none",
        getComputedStyle(row).paddingTop,
      ];
      card.remove();
      row.remove();
      return values;
    });
  }
  for (const [i, a] of THEMES.entries()) {
    for (const b of THEMES.slice(i + 1)) {
      const shared = prints[a].filter((v, k) => v === prints[b][k]).length;
      expect(shared, `${a} and ${b} share ${shared} of 7: ${JSON.stringify([prints[a], prints[b]])}`).toBeLessThanOrEqual(3);
    }
  }
});

/** The parts a person recognises a design by. Colours are left out: a recolour must not pass for a new layout. */
const PARTS = {
  "current menu item": '[data-slot="sidebar-menu-button"][aria-current], [data-slot="tab"]:is([aria-current], [data-current])',
  "page heading": '[data-slot="page-header"]',
  "page actions": '[data-slot="page-actions"]',
  "current filter": '[data-slot="filter"][aria-current]',
  field: '[data-slot="input"]',
} as const;

test("each theme lays its parts out in its own way", async ({ page }) => {
  await asEmployee(page, "en");
  const looks: Record<string, Record<string, string>> = {};
  for (const theme of THEMES) {
    await page.evaluate((t) => {
      localStorage.setItem("orvion.theme", t);
      localStorage.setItem("theme", "light");
    }, theme);
    await page.goto("/en/app/leads");
    await expect(shown(page, "theme-toggle")).toBeVisible();
    looks[theme] = await page.evaluate((parts) => {
      const SHAPE = ["display", "position", "borderTopLeftRadius", "borderBottomLeftRadius", "borderTopWidth", "borderBottomWidth", "paddingTop", "paddingLeft", "fontSize", "fontWeight"] as const;
      const shape = (el: Element, pseudo?: string) => {
        const c = getComputedStyle(el, pseudo);
        if (pseudo && (c.content === "none" || c.content === "normal")) return "";
        const filled = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(c.backgroundColor);
        return [...SHAPE.map((k) => c[k]), filled, ...(pseudo ? [c.width, c.height] : [])].join(" ");
      };
      const found = (selector: string) => [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length > 0);
      return Object.fromEntries(
        Object.entries(parts).map(([name, selector]) => {
          const el = found(selector);
          if (!el) return [name, "missing"];
          const inner = el.querySelector("h1, [data-slot='tab-icon'], [data-slot='button']");
          return [name, [shape(el), shape(el, "::before"), shape(el, "::after"), inner ? shape(inner) : ""].join(" | ")];
        }),
      );
    }, PARTS);
  }
  for (const part of Object.keys(PARTS)) {
    const seen = THEMES.map((theme) => looks[theme][part]);
    expect(seen, `${part} is on the page`).not.toContain("missing");
    expect(new Set(seen).size, `${part} has one layout per theme: ${JSON.stringify(seen, null, 1)}`).toBe(THEMES.length);
  }
});

test("the task and import choices wear each theme's tabs, and an empty command bar is not drawn", async ({ page }) => {
  await asEmployee(page, "en");
  const shape = () =>
    page.locator('[data-slot="filter"][aria-current]').first().evaluate((el) => {
      const c = getComputedStyle(el);
      return [c.borderTopLeftRadius, c.borderTopWidth, c.borderBottomWidth, c.fontWeight, c.backgroundColor, c.color].join(" ");
    });
  for (const theme of THEMES) {
    await page.evaluate((t) => {
      localStorage.setItem("orvion.theme", t);
      localStorage.setItem("theme", "light");
    }, theme);
    const shapes: string[] = [];
    for (const path of ["/en/app/leads", "/en/app/tasks", "/en/app/import"]) {
      await page.goto(path);
      await expect(page.locator('[data-slot="filter"][aria-current]').first()).toBeVisible();
      shapes.push(await shape());
    }
    expect(new Set(shapes).size, `${theme}: ${JSON.stringify(shapes)}`).toBe(1);
    // A page whose only action does not apply leaves the bar empty, so the same bar without children is measured.
    await page.goto("/en/app/leads");
    const empty = await page.locator('[data-slot="page-actions"]').first().evaluate((el) => {
      const bare = el.cloneNode(false) as Element;
      el.after(bare);
      return getComputedStyle(bare).display;
    });
    expect(empty, `${theme}: an empty command bar`).toBe("none");
  }
});

test("a page prints as dark ink on white paper from any look", async ({ page }) => {
  await asEmployee(page, "en");
  await page.evaluate(() => {
    localStorage.setItem("orvion.theme", "glass");
    localStorage.setItem("theme", "dark");
  });
  await page.goto("/en/app/leads");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.emulateMedia({ media: "print" });
  // Painted on a canvas, so a colour in any notation comes back as the bytes it shows.
  const paint = () =>
    page.evaluate(() => {
      const draw = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const bytes = (colour: string) => {
        draw.fillStyle = "white";
        draw.fillRect(0, 0, 1, 1);
        draw.fillStyle = colour;
        draw.fillRect(0, 0, 1, 1);
        return Math.max(...draw.getImageData(0, 0, 1, 1).data.slice(0, 3));
      };
      return { paper: bytes(getComputedStyle(document.body).backgroundColor), ink: bytes(getComputedStyle(document.querySelector("main h1")!).color) };
    });
  await expect.poll(async () => (await paint()).paper).toBe(255);
  expect((await paint()).ink).toBeLessThan(90);
});

for (const locale of ["en", "ar"] as const) {
  const text = locale === "ar" ? ar : en;
  test(`Help opens on the guide of this page, in ${locale}`, async ({ page }) => {
    await asEmployee(page, locale);
    await page.goto(`/${locale}/app/leads`);
    const open = shown(page, "help-open");
    await expect(open).toHaveAccessibleName(text.Help.title);
    await open.click();
    const panel = page.getByTestId("help-panel");
    await expect(panel.getByTestId("help-topic-leads")).toContainText(text.Crm.newLead);
    await expect(panel).not.toContainText("[");
    await expect(panel.getByText(text.Help.thisPage)).toBeVisible();
    await expectAccessible(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // Another topic takes the reader to its heading; closing gives focus back to the button.
    await panel.getByRole("button", { name: text.Nav.customers, exact: true }).click();
    await expect(panel.getByRole("heading", { name: text.Nav.customers, exact: true })).toBeFocused();
    await expect(panel.getByText(text.Help.thisPage)).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(open).toBeFocused();
  });
}
