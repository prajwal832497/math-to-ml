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
      page.getByRole('button', { name: /Ask AI to build a Context Check.*Fourier Transform/i })
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Year-view Family Tree highlights roots, AI uses, core concepts inspector, and isolates subtree', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/map/');
    await expect(page.getByText('Year 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Year 3', { exact: true })).toBeVisible();
    await expect(page.getByText(/Core Concepts Inside/i)).toBeVisible();

    // Switch to Semester View and back to Year View
    await page.getByRole('button', { name: /Semester View/i }).click();
    await expect(page.getByText('Semester 1', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Year View/i }).click();

    // Isolate selected subtree (default backprop)
    await page.getByRole('button', { name: /Isolate .* Tree/i }).click();
    await expect(page.getByRole('button', { name: /Show Full Syllabus/i })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('5-Min Before Class lists prerequisites and generates warm-up checks for any syllabus topic', async ({
    page,
  }) => {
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

    // Pick Diffusion (previously empty warmup, now populated deterministically)
    await page.getByRole('button', { name: /Diffusion/i }).first().click();
    await expect(page.getByText(/Question 1/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('3-View Concept workspace runs Core Concepts, Instant Repair + AI Diagnosis, Visualise & Code, Practice & Persistent Drawer', async ({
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

    // View 1: Core Concepts + instant 0ms adaptive diagnosis on wrong option "(3, 8)"
    await expect(page.getByText(/Core Concepts \(3 bite-sized pieces\)/i)).toBeVisible();
    await page.getByRole('button', { name: '(3, 8)', exact: true }).click();
    await expect(page.getByText(/What Is Wrong & Fix \(Q1\)/i)).toBeVisible();
    await expect(page.getByText(/Focus:\s*elementwise vs scalar/i)).toBeVisible();

    // Inline Depth-1 Prerequisite Refresher Drawer
    await page
      .getByRole('button', { name: /Still shaky\? Open quick refresher on prerequisite: Vectors/i })
      .click();
    await expect(page.getByText(/Quick Prerequisite Refresher: Vectors/i)).toBeVisible();

    // Request live AI tailored diagnosis
    await page.getByRole('button', { name: /Adapt Explanation with AI/i }).click();
    await expect(page.getByText(/Personalized AI Diagnosis/i)).toBeVisible({
      timeout: 45_000,
    });

    // View 2: Visualise & Code
    await page.getByRole('button', { name: /2\. Visualise & Code/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByText(/Step 2 \/ 5/i)).toBeVisible();
    const codeBtns = page.getByRole('button', { name: /np\.linalg\.norm\(a\)/ });
    await codeBtns.nth(1).click();
    await expect(page.getByText(/length of "king"/i)).toBeVisible();

    // View 3: Practice & Cheat Sheet + Offline Comparison + Live AI Breakdown Check
    await page.getByRole('button', { name: /3\. Practice & Cheat Sheet/i }).click();
    await page.getByRole('button', { name: /Compare With Answer/i }).click();
    await expect(page.getByText('Reference Answer', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Show 5-Step Worked Breakdown/i }).click();
    await expect(page.getByText(/Step 1: Dot products with cat/i)).toBeVisible();

    await page
      .getByPlaceholder(/First I checked vector sizes/i)
      .fill(
        'I multiplied pairs to get 8 for dog and 1 for car, then divided by vector lengths so length does not fool us.'
      );
    await page.getByRole('button', { name: /Review My Breakdown with AI/i }).click();
    await expect(page.getByText(/What you nailed|right|cosine/i).first()).toBeVisible({
      timeout: 45_000,
    });

    // Persistent Symbol Key & Ask AI drawer across views
    await page.getByRole('button', { name: /Symbol Key.*Ask AI/i }).click();
    await expect(page.getByText(/Symbol-to-plain-English translator/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Non-curated RVCE syllabus concept loads offline Schema v2 breakdown immediately across 3 views', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/concept/lagrange/');
    await expect(page.getByRole('heading', { name: 'Lagrange Multipliers' })).toBeVisible();
    await expect(page.getByText(/MML Textbook Grounded/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /Core Concepts \(\d+ bite-sized pieces\)/i })).toBeVisible();

    await page.getByRole('button', { name: /2\. Visualise & Code/i }).click();
    await expect(page.getByText(/What If This Math Didn't Exist/i)).toBeVisible();

    await page.getByRole('button', { name: /3\. Practice & Cheat Sheet/i }).click();
    await expect(page.getByText(/1-Page Visual Cheat Sheet/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Arbitrary custom math topic outside syllabus generates a complete Schema v2 lesson', async ({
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
    await expect(
      page.getByRole('heading', { name: /Core Concepts \(\d+ bite-sized pieces\)/i })
    ).toBeVisible({ timeout: 45_000 });
    await page.getByRole('button', { name: /2\. Visualise & Code/i }).click();
    await expect(page.getByText(/Inside Shortcut Tools/i)).toBeVisible();
    await page.getByRole('button', { name: /3\. Practice & Cheat Sheet/i }).click();
    await expect(page.getByText(/Recommended Textbook Sections/i)).toBeVisible();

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
