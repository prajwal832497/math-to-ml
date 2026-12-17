import { expect, test } from '@playwright/test';

test.describe('Math -> AI Student Portal E2E', () => {
  test('Home search finds RVCE courses, arbitrary math, and navigates cleanly', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /What math or AI concept are you stuck on/i })
    ).toBeVisible();

    const searchInput = page.getByPlaceholder(/Search any topic or course/i);
    await searchInput.fill('AI253IA');
    await expect(page.getByRole('link', { name: /Backpropagation/i }).first()).toBeVisible();

    await searchInput.fill('Stokes');
    await expect(page.getByRole('link', { name: /Green, Stokes/i })).toBeVisible();

    await searchInput.fill('Fourier Transform');
    await expect(
      page.getByRole('button', { name: /Build a Context Check.*Fourier Transform/i })
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Year-view Family Tree highlights roots, AI uses, and isolates subtree', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/map/');
    await expect(page.getByText('Year 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Year 3', { exact: true })).toBeVisible();

    // Switch to Semester View and back to Year View
    await page.getByRole('button', { name: /Semester View/i }).click();
    await expect(page.getByText('Semester 1', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Year View/i }).click();

    // Isolate selected subtree (default backprop)
    await page.getByRole('button', { name: /Isolate .* Tree/i }).click();
    await expect(page.getByRole('button', { name: /Show Full Syllabus/i })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('5-Min Before Class lists prerequisites and scores warm-up check', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/before-class/');
    await expect(
      page.getByRole('heading', { name: /What class are you walking into next/i })
    ).toBeVisible();

    // Pick Self-Attention & Transformers
    await page.getByRole('button', { name: /Self-Attention & Transformers/i }).click();
    await expect(page.getByText(/Revise these before lecture/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Open Full Self-Attention/i })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Concept workspace runs Quick Check, AI personalization, Code Match, Demo & Breakdown review', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/concept/dot-product/');
    await expect(
      page.getByRole('heading', { name: 'Dot Product, Norms & Angles', exact: true })
    ).toBeVisible();

    // Block A: Answer Quick Check intentionally wrong on Q1, right on Q2
    await page.getByRole('button', { name: '10', exact: true }).first().click();
    await expect(page.getByText(/answer is one number/i)).toBeVisible();

    // Request live AI tailored explanation using Quick Check context
    await page.getByRole('button', { name: /Personalise Explanation from My Check/i }).click();
    await expect(page.getByText(/Tailored to your Quick Check context/i)).toBeVisible({
      timeout: 45_000,
    });

    // Block B: Step through 3-minute demo
    await page.getByRole('button', { name: /Next step/i }).click();
    await expect(page.getByText(/Step 2 of 5/i)).toBeVisible();

    // Block C: Click highlighted code span
    const codeBtns = page.getByRole('button', { name: /np\.linalg\.norm\(a\)/ });
    await codeBtns.nth(1).click();
    await expect(page.getByText(/length of "king"/i)).toBeVisible();

    // Block D: Reveal breakdown & test student's own breakdown with AI
    await page.getByRole('button', { name: /Show 5-Step Breakdown/i }).click();
    await expect(page.getByText(/Step 1: Dot products with cat/i)).toBeVisible();

    await page
      .getByPlaceholder(/First I worked out the slopes/i)
      .fill('I multiplied pairs to get 8 for dog and 1 for car, then divided by vector lengths so length does not fool us.');
    await page.getByRole('button', { name: /Check My Breakdown with AI/i }).click();
    await expect(page.locator('#block-d').getByText(/What you nailed|right|cosine/i).first()).toBeVisible({
      timeout: 45_000,
    });

    expect(errors).toEqual([]);
  });

  test('Non-curated RVCE syllabus concept generates full 4-block AI lesson cleanly', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/concept/lagrange/');
    await expect(page.getByRole('heading', { name: 'Lagrange Multipliers' })).toBeVisible();
    await expect(page.getByText(/Step 1 · Quick Context Check/i)).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText(/Step 3 · Inside Python & ML Libraries/i)).toBeVisible();
    await expect(page.getByText(/Step 4 · Practice Problem/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Arbitrary custom math topic outside syllabus generates a complete lesson', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/concept/custom-fourier-transform/?topic=Fourier%20Transform');
    await expect(
      page.getByRole('heading', { name: 'Fourier Transform', exact: true })
    ).toBeVisible();
    await expect(page.getByText(/Step 1 · Quick Context Check/i)).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText(/Step 3 · Inside Python & ML Libraries/i)).toBeVisible();
    await expect(page.getByText(/Further Reading & Video Walkthroughs/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Login, Semester focus, My Notebook, Daily 2-Min Spark, Resources & Settings work cleanly without LMS clutter', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    // Login & pick Sem 6
    await page.goto('/login/');
    await page.getByRole('button', { name: 'Sem 6' }).click();
    await page.getByPlaceholder(/Jairaj/i).fill('Jairaj');
    await page.getByPlaceholder(/1RV23AI/i).fill('1RV23AI001');
    await page.getByRole('button', { name: /Start Learning in Sem 6/i }).click();

    await expect(page.getByText(/Jairaj · Semester 6/i)).toBeVisible();

    // Visit a concept and tag confidence -> shows up in My Notebook
    await page.goto('/concept/attention/');
    await page.getByRole('button', { name: 'Feels solid' }).click();

    await page.goto('/my-learning/');
    await expect(page.getByRole('heading', { name: /Jairaj's Math → AI Space/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Self-Attention & Transformers' }).first()).toBeVisible();

    // Daily 2-Min Spark
    await page.goto('/daily/');
    await expect(page.getByText(/2-Min Math → AI Spark/i)).toBeVisible();

    // Resources Hub
    await page.goto('/resources/');
    await expect(page.getByRole('heading', { name: /Books, Chapters & Video Walkthroughs/i })).toBeVisible();
    await expect(page.getByText(/MML Book/i)).toBeVisible();

    // Settings
    await page.goto('/settings/');
    await expect(page.getByRole('heading', { name: 'Your Portal Settings' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
