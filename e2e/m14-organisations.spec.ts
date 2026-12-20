import { expect, test } from "@playwright/test";

import { adminRest, loginEmail, seedId } from "./helpers";

const ORG = seedId("org:1");
const C1 = seedId("centre:1");
const C2 = seedId("centre:2");
const C3 = seedId("centre:3");

test.afterAll(async () => {
  // re-runnable: centre 3 back to independent, E2E networks and extra managers removed
  await adminRest(`centres?id=eq.${C3}`, {
    method: "PATCH",
    body: { organisation_id: null },
  });
  await adminRest("organisations?name=like.E2E*&deleted_at=is.null", {
    method: "PATCH",
    body: { deleted_at: new Date().toISOString() },
  });
  const [p] = await adminRest("profiles?phone=eq.%2B237670123456&select=id");
  if (p)
    await adminRest(
      `memberships?profile_id=eq.${p.id}&role=eq.owner&deleted_at=is.null`,
      { method: "PATCH", body: { deleted_at: new Date().toISOString() } },
    );
});

test("head office sees all branches, appoints a branch manager and switches branch", async ({
  page,
}) => {
  await loginEmail(page, "head@demo.cm");
  await expect(page.getByTestId("owner-dashboard")).toBeVisible();
  await expect(page.getByTestId("org-current-branch")).toBeVisible();
  await page.getByTestId(`org-open-${ORG}`).click();
  await expect(page.getByTestId("org-overview")).toBeVisible();
  await expect(page.getByTestId("org-compare")).toBeVisible();
  await expect(page.getByTestId("org-method-total-cash")).toBeVisible();
  await expect(page.getByTestId("org-method-total-mobile")).toBeVisible();
  await expect(page.getByTestId("org-alerts")).toBeVisible();
  await expect(page.getByTestId(`branch-${C1}`)).toBeVisible();
  await expect(page.getByTestId(`branch-${C2}`)).toBeVisible();
  await expect(page.getByTestId(`branch-${C3}`)).toHaveCount(0);
  const total = Number(
    await page
      .getByTestId("org-total-students")
      .getByText(/^\d+$/)
      .textContent(),
  );
  const b2 = Number(
    await page
      .getByTestId(`branch-students-${C2}`)
      .getByText(/^\d+$/)
      .textContent(),
  );
  const b1 = Number(
    await page
      .getByTestId(`branch-students-${C1}`)
      .getByText(/^\d+$/)
      .textContent(),
  );
  expect(total).toBe(b1 + b2);

  await page.getByTestId(`mgr-add-${C2}`).click();
  await page.getByTestId(`mgr-name-${C2}`).fill("Gérant E2E");
  await page.getByTestId(`mgr-phone-${C2}`).fill("+237670123456");
  await page.getByTestId(`mgr-save-${C2}`).click();
  await expect(
    page.getByTestId(`managers-${C2}`).getByText("Gérant E2E"),
  ).toBeVisible();

  await page.getByTestId(`branch-switch-${C2}`).click();
  await expect(page.getByTestId("owner-dashboard")).toBeVisible();
  await expect(page.getByTestId(`org-banner-${ORG}`)).toContainText(
    "Sprachschule Akwa",
  );
  await expect(page.getByTestId("stat-active")).toContainText(String(b2));

  // one tap on the home banner switches back to the other branch
  await page.getByTestId(`org-branch-chip-${C1}`).click();
  await expect(page.getByTestId(`org-banner-${ORG}`)).toContainText(
    /Yaoundé|Bastos/,
  );
  await expect(page.getByTestId("stat-active")).toContainText(String(b1));
});

test("a branch manager sees only the own branch", async ({ page }) => {
  await loginEmail(page, "owner1@demo.cm");
  await expect(page.getByTestId("owner-dashboard")).toBeVisible();
  await expect(page.getByTestId(`org-open-${ORG}`)).toHaveCount(0);
  await page.goto(`/org/${ORG}`);
  await expect(page.getByTestId(`branch-${C2}`)).toHaveCount(0);
});

test("super admin creates a network, adds a branch and a head", async ({
  page,
}) => {
  await loginEmail(page, "admin@demo.cm");
  await page.goto("/admin");
  await page.getByTestId("platform-orgs-open").click();
  await expect(page.getByTestId(`org-${ORG}`)).toBeVisible();
  await expect(page.getByTestId(`org-centre-${C1}`)).toBeVisible();
  await page.getByTestId("org-name").fill("E2E Netz");
  await page.getByTestId("org-create").click();
  await expect
    .poll(
      async () =>
        (
          await adminRest(
            "organisations?name=eq.E2E Netz&deleted_at=is.null&select=id",
          )
        ).length,
    )
    .toBe(1);
  const [o] = await adminRest(
    "organisations?name=eq.E2E Netz&deleted_at=is.null&select=id",
  );
  await expect(page.getByTestId(`org-${o.id}`)).toBeVisible();
  await page.getByTestId(`org-add-centre-${o.id}`).click();
  await page.getByTestId(`org-add-centre-${o.id}-opt-${C3}`).click();
  await page.getByTestId(`org-add-centre-save-${o.id}`).click();
  await expect(
    page.getByTestId(`org-${o.id}`).getByTestId(`org-centre-${C3}`),
  ).toBeVisible();
  await page.getByTestId(`head-name-${o.id}`).fill("Directeur E2E");
  await page.getByTestId(`head-email-${o.id}`).fill("head.e2e@demo.cm");
  await page.getByTestId(`head-add-${o.id}`).click();
  await expect(
    page.getByTestId(`org-${o.id}`).getByText("Directeur E2E"),
  ).toBeVisible();
  const [c] = await adminRest(`centres?id=eq.${C3}&select=organisation_id`);
  expect(c.organisation_id).toBe(o.id);
});
