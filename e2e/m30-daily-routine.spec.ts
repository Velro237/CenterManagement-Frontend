import { expect, test } from '@playwright/test';

import type { Page } from '@playwright/test';

import { adminRest, loginEmail, logout as logoutFromTab, seedId, fillPersonal } from './helpers';

// Definition of done of phase 2: the daily routine in every profile centre A–E
// (enrol → payment → attendance → result), and every module the centre has switched off leaves no trace.

type ModuleKey = 'assessment_plan' | 'reports' | 'contracts' | 'textbooks' | 'parents';

interface Profile {
  centre: string; // seed label of the centre
  cls: string; // seed label of the class
  desk: string; // who enrols and takes the payment
  teacher: string; // who takes attendance and enters results
  off: ModuleKey[];
  on: ModuleKey[];
}

const PROFILES: Record<'A' | 'B' | 'C' | 'D' | 'E', Profile> = {
  // A: large institute, every module on
  A: {
    centre: 'centre:A',
    cls: 'class:A:A1',
    desk: 'frontdesk.a@demo.cm',
    teacher: 'teacher.a@demo.cm',
    off: [],
    on: ['assessment_plan', 'contracts', 'textbooks'],
  },
  // B: small school, the owner does everything
  B: {
    centre: 'centre:B',
    cls: 'class:B:A1',
    desk: 'owner.b@demo.cm',
    teacher: 'owner.b@demo.cm',
    off: ['assessment_plan', 'reports', 'contracts', 'textbooks', 'parents'],
    on: [],
  },
  // C: mid-sized centre with a secretariat
  C: {
    centre: 'centre:C',
    cls: 'class:C:A1',
    desk: 'frontdesk.c@demo.cm',
    teacher: 'teacher.c@demo.cm',
    off: ['assessment_plan', 'contracts'],
    on: ['textbooks'],
  },
  // D: exam-preparation centre
  D: {
    centre: 'centre:D',
    cls: 'class:D:B1',
    desk: 'frontdesk.d@demo.cm',
    teacher: 'teacher.d@demo.cm',
    off: ['contracts', 'parents'],
    on: ['assessment_plan', 'textbooks'],
  },
  // E: network, site E1 run by its local manager
  E: {
    centre: 'centre:E1',
    cls: 'class:E1:A1',
    desk: 'manager.e1@demo.cm',
    teacher: 'teacher.e1@demo.cm',
    off: ['contracts', 'textbooks'],
    on: ['assessment_plan'],
  },
};

async function logout(page: Page) {
  await page.goto('/more');
  await logoutFromTab(page);
}

/** Where each module shows itself to the desk / teacher; a switched-off module must leave none of these. */
async function expectModules(page: Page, p: Profile, where: 'more' | 'class' | 'student') {
  const markers: Record<ModuleKey, Partial<Record<typeof where, string>>> = {
    assessment_plan: { class: 'open-results' },
    reports: { class: 'open-reports' },
    contracts: { more: 'more-cases', student: 'student-case-new' },
    textbooks: { more: 'more-textbooks' },
    parents: { student: 'guardian-add' },
  };
  // on the student file each marker lives in its tab
  const tabs: Partial<Record<ModuleKey, string>> = { contracts: 'payments', parents: 'family' };
  for (const m of p.off) {
    const id = markers[m][where];
    if (id && where === 'student' && tabs[m]) await page.getByTestId(`student-tab-${tabs[m]}`).click();
    if (id) await expect(page.getByTestId(id), `${m} is off: ${id} must not exist`).toHaveCount(0);
  }
  for (const m of p.on) {
    const id = markers[m][where];
    if (id && where === 'student' && tabs[m]) await page.getByTestId(`student-tab-${tabs[m]}`).click();
    if (id) await expect(page.getByTestId(id).first(), `${m} is on: ${id} is shown`).toBeVisible();
  }
}

for (const [key, p] of Object.entries(PROFILES)) {
  test(`${key}: daily routine – enrol, payment, attendance, result; switched-off modules invisible`, async ({ page }) => {
    test.setTimeout(120_000);
    const classId = seedId(p.cls);
    const centreId = seedId(p.centre);

    // 1. enrol a new student into the class
    await loginEmail(page, p.desk);
    await page.getByTestId('tab-more').click();
    await expect(page.getByTestId('more-screen')).toBeVisible();
    await expectModules(page, p, 'more');
    await page.getByTestId('tab-students').click();
    await page.getByTestId('students-add').click();
    const name = `Élève Routine ${key} ${Date.now()}`;
    await page.getByTestId('student-name').fill(name);
    await page.getByTestId('student-phone').fill(`6${String(Date.now()).slice(-8)}`);
    await fillPersonal(page);
    const [{ level_id }] = (await adminRest(`classes?id=eq.${classId}&select=level_id`)) as { level_id: string }[];
    await page.getByTestId('student-level').click();
    await page.getByTestId(`student-level-opt-${level_id}`).click();
    await page.getByTestId('student-class').click();
    await page.getByTestId(`student-class-opt-${classId}`).click();
    await page.getByTestId('student-save').click();
    await expect(page.getByTestId('student-detail')).toBeVisible();
    await expect(page.getByText(name).first()).toBeVisible();
    await expect.poll(() => page.url()).toMatch(/\/student\/[0-9a-f-]{36}/);
    const studentId = page.url().match(/\/student\/([0-9a-f-]{36})/)![1];
    const [enr] = (await adminRest(`enrolments?student_id=eq.${studentId}&class_id=eq.${classId}&select=centre_id,status`)) as {
      centre_id: string;
      status: string;
    }[];
    expect(enr).toEqual({ centre_id: centreId, status: 'active' });
    await expectModules(page, p, 'student');

    // 2. payment at the desk
    await page.getByTestId('student-tab-payments').click();
    await page.locator('[data-testid^="pay-fee-"]').first().click();
    await expect(page.getByTestId('payment-form')).toBeVisible();
    await page.getByTestId('payment-amount').fill('5000');
    await page.getByTestId('payment-submit').click();
    await expect(page.getByTestId('payment-success')).toBeVisible();
    const pays = (await adminRest(`payments?student_id=eq.${studentId}&select=amount,centre_id`)) as { amount: number; centre_id: string }[];
    expect(pays).toEqual([{ amount: 5000, centre_id: centreId }]);
    await logout(page);

    // 3. attendance in the latest held session
    const [session] = (await adminRest(
      `sessions?class_id=eq.${classId}&date=lte.${new Date().toISOString().slice(0, 10)}&kind=neq.practice&deleted_at=is.null&order=date.desc,start_time.desc&limit=1&select=id`,
    )) as { id: string }[];
    expect(session).toBeTruthy();
    await loginEmail(page, p.teacher);
    await page.goto(`/class/${classId}`);
    await expect(page.getByTestId('class-detail')).toBeVisible();
    await expectModules(page, p, 'class');
    await page.goto(`/attendance/${session.id}`);
    await expect(page.getByTestId('attendance-sheet')).toBeVisible();
    await page.getByTestId('attendance-all-present').click();
    await page.getByTestId(`att-${studentId}-late`).click();
    await page.getByTestId('attendance-save').click();
    // A uses class representatives: with a rep's draft open, saving confirms the draft (with corrections)
    await expect(page.getByTestId('attendance-saved').or(page.getByTestId('draft-result'))).toBeVisible();
    await expect
      .poll(
        async () => ((await adminRest(`attendance?session_id=eq.${session.id}&student_id=eq.${studentId}&select=status`)) as { status: string }[])[0]?.status,
      )
      .toBe('late');

    // 4. result: a centre test for the class, the teacher enters the new student's marks
    const [exam] = (await adminRest('centre_exams', {
      method: 'POST',
      body: {
        centre_id: centreId,
        class_id: classId,
        type: 'mock',
        title: `Test routine ${key}`,
        date: new Date().toISOString().slice(0, 10),
        max_points_per_module: 25,
      },
    })) as { id: string }[];
    await page.goto(`/centre-exam/${exam.id}`);
    await expect(page.getByTestId('exam-results-editor')).toBeVisible();
    for (const [m, v] of [
      ['lesen', '20'],
      ['horen', '18'],
      ['schreiben', '17'],
      ['sprechen', '21'],
    ] as const) {
      await page.getByTestId(`exam-${studentId}-${m}`).fill(v);
    }
    await page.getByTestId('exam-save').click();
    await expect(page.getByTestId('exam-saved')).toBeVisible();
    const results = (await adminRest(`exam_results?centre_exam_id=eq.${exam.id}&student_id=eq.${studentId}&select=centre_id,passed`)) as {
      centre_id: string;
      passed: boolean;
    }[];
    expect(results).toHaveLength(1);
    expect(results[0].centre_id).toBe(centreId);
    await logout(page);
  });
}
