const { expect, test } = require('@playwright/test');
const { readFile } = require('node:fs/promises');

async function addTransaction(page, { type = 'expense', amount, description, date } = {}) {
  await page.goto('/transactions');
  await page.getByRole('button', { name: /Add transaction/ }).click();
  if (type === 'income') await page.getByRole('radio', { name: 'Income' }).check();

  await page.locator('input[name="amount"]').fill(String(amount));
  await page.locator('input[name="description"]').fill(description);
  if (date) await page.locator('input[name="date"]').fill(date);
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.locator('form.modal')).toBeHidden({ timeout: 10_000 });
}

test('browser favicon and app icon assets are available', async ({ page, request }) => {
  await page.goto('/');

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/favicon-v2.svg',
  );
  await expect(page.locator('link[rel="icon"][type="image/png"]')).toHaveAttribute(
    'href',
    '/icon-192-v2.png',
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/apple-touch-icon-v2.png',
  );

  for (const path of [
    '/favicon-v2.svg',
    '/icon-192-v2.png',
    '/icon-512-v2.png',
    '/icon-maskable-512.png',
    '/apple-touch-icon-v2.png',
  ]) {
    expect((await request.get(path)).ok(), `${path} should be available`).toBe(true);
  }
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.icons).toContainEqual(
    expect.objectContaining({ src: '/icon-maskable-512.png', purpose: 'maskable' }),
  );
});

test('all main pages render', async ({ page }) => {
  const pages = [
    ['/', '.cashflow-hero'],
    ['/transactions', '.ledger'],
    ['/categories', '[aria-label="Edit Food & dining"]'],
    ['/budget', '[aria-label="Food & dining monthly limit"]'],
    ['/loans', '.liability-summary'],
    ['/reports', '.report-kpis'],
    ['/settings', '.appearance-panel'],
  ];

  for (const [path, selector] of pages) {
    await page.goto(path);
    await expect(page.locator(selector)).toBeVisible();
  }
});

test('transaction form validates and saves trimmed descriptions with matching categories', async ({
  page,
}) => {
  await page.goto('/transactions');
  await page.getByRole('button', { name: /Add transaction/ }).click();

  const amount = page.locator('input[name="amount"]');
  const description = page.locator('input[name="description"]');
  const category = page.locator('select[name="category"]');

  await amount.fill('0');
  await description.fill('Invalid amount');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  expect(await amount.evaluate((input) => input.validity.rangeUnderflow)).toBe(
    true,
  );

  await amount.fill('12.34');
  await description.fill('   ');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  expect(await description.evaluate((input) => input.validity.customError)).toBe(
    true,
  );

  await page.getByRole('radio', { name: 'Income' }).check();
  await expect(category.locator('option')).toHaveCount(1);
  await page.getByRole('radio', { name: 'Expense' }).check();
  expect(
    await category
      .locator('option')
      .evaluateAll((options) => options.some((option) => option.textContent?.includes('Income'))),
  ).toBe(false);

  await description.fill('  Playwright transaction  ');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.locator('.transaction-table')).toContainText('Playwright transaction');
});

test('category names and search normalize whitespace and reject duplicates', async ({ page }) => {
  await page.goto('/categories');
  await page.getByPlaceholder('Search').fill('  food & dining  ');
  await expect(page.getByRole('button', { name: 'Edit Food & dining' })).toBeVisible();

  await page.getByRole('button', { name: 'Add' }).click();
  const name = page.getByRole('textbox', { name: 'Category Name' });
  await name.fill('   ');
  await page.getByRole('button', { name: 'Save Category' }).click();
  await expect(page.getByRole('alert')).toHaveText('Category name cannot be blank.');

  await name.fill('  FOOD & DINING  ');
  await page.getByRole('button', { name: 'Save Category' }).click();
  await expect(page.getByRole('alert')).toHaveText('A category with this name already exists.');
});

test('budget validation rejects negative values and persists zero', async ({ page }) => {
  await page.goto('/budget');
  const limit = page.getByRole('spinbutton', { name: 'Food & dining monthly limit' });

  await limit.fill('-1');
  await limit.press('Tab');
  await expect(page.getByRole('alert')).toHaveText(
    'Enter zero or a non-negative amount with at most two decimal places.',
  );

  await limit.fill('0');
  await limit.press('Enter');
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const request = indexedDB.open('WealthFlowDB_local-demo');
        const db = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const id = `${new Date().toISOString().slice(0, 7)}_food`;
        const read = db.transaction('budgets').objectStore('budgets').get(id);
        return await new Promise((resolve, reject) => {
          read.onsuccess = () => resolve(read.result?.limitAmount);
          read.onerror = () => reject(read.error);
        });
      }),
    )
    .toBe(0);
  await page.reload();
  await expect(page.getByRole('spinbutton', { name: 'Food & dining monthly limit' })).toHaveValue(
    '0',
  );
});

test('NAV-04 primary navigation keeps browser history and active state in sync', async ({ page }) => {
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Primary' });

  await navigation.getByRole('link', { name: 'Categories' }).click();
  await expect(page).toHaveURL(/\/categories$/);
  await expect(navigation.locator('a.active')).toHaveAttribute('href', '/categories');

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(navigation.locator('a.active')).toHaveAttribute('href', '/');
  await page.goForward();
  await expect(page).toHaveURL(/\/categories$/);
});

test('NAV-08 main routes fit a 320px viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  const routes = [
    ['/', '.cashflow-hero'],
    ['/transactions', '.ledger'],
    ['/categories', '[aria-label="Edit Food & dining"]'],
    ['/budget', '[aria-label="Food & dining monthly limit"]'],
    ['/loans', '.liability-summary'],
    ['/reports', '.report-kpis'],
    ['/settings', '.appearance-panel'],
  ];

  for (const [path, selector] of routes) {
    await page.goto(path);
    await expect(page.locator(selector)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBe(false);
  }
});

test('DASH-02 dashboard cash flow reflects income and expenses', async ({ page }) => {
  await addTransaction(page, { amount: 1000, description: 'QA salary', type: 'income' });
  await addTransaction(page, { amount: 250, description: 'QA groceries' });
  await page.goto('/');

  await expect(page.locator('.cashflow-total')).toContainText('750');
  await expect(page.locator('.cashflow-split')).toContainText('₹1,000');
  await expect(page.locator('.cashflow-split')).toContainText('₹250');
});

test('DASH-07 budget alert appears at the limit, not below it', async ({ page }) => {
  await addTransaction(page, { amount: 4999, description: 'Below food budget' });
  await page.goto('/');
  await expect(page.locator('.budget-alert-card')).toHaveCount(0);

  await addTransaction(page, { amount: 1, description: 'At food budget' });
  await page.goto('/');
  await expect(page.locator('.budget-alert-card').filter({ hasText: 'Food & dining' })).toBeVisible();
});

test('CAT-02 category search shows an empty state and restores the list when cleared', async ({
  page,
}) => {
  await page.goto('/categories');
  const search = page.getByPlaceholder('Search');

  await search.fill('no such category');
  await expect(page.getByText('No categories found.')).toBeVisible();
  await search.clear();
  await expect(page.getByRole('button', { name: 'Edit Food & dining' })).toBeVisible();
});

test('CAT-06 CAT-07 CAT-09 new category settings persist after save', async ({ page }) => {
  await page.goto('/categories');
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('textbox', { name: 'Category Name' }).fill('  Travel  ');
  await page.locator('.category-budget-input input').fill('2000');
  await page.locator('.category-color-row button[aria-label="Choose #159b78"]').click();
  await page.locator('.category-icon-row button').nth(1).click();

  const keyword = page.getByPlaceholder('Type a keyword and press Enter');
  await keyword.fill('Rail');
  await keyword.press('Enter');
  await keyword.fill('rail');
  await keyword.press('Enter');
  await expect(page.locator('.keyword-chips button')).toHaveCount(1);

  await page.getByRole('button', { name: 'Save Category' }).click();
  await expect(page.getByRole('button', { name: 'Edit Travel' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Travel' }).click();
  await expect(page.getByRole('textbox', { name: 'Category Name' })).toHaveValue('Travel');
  await expect(page.locator('.category-budget-input input')).toHaveValue('2000');
  await expect(page.locator('.keyword-chips')).toContainText('Rail');
  await expect(
    page.locator('.category-color-row button[aria-label="Choose #159b78"]'),
  ).toHaveClass(/selected/);
});

test('CAT-10 canceling an edit leaves the saved category unchanged', async ({ page }) => {
  await page.goto('/categories');
  await page.getByRole('button', { name: 'Edit Food & dining' }).click();
  await page.getByRole('textbox', { name: 'Category Name' }).fill('Unsaved rename');
  await page.getByRole('button', { name: 'Close category editor' }).click();
  await expect(page.getByRole('button', { name: 'Edit Food & dining' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Unsaved rename' })).toHaveCount(0);
});

test('CAT-11 archiving a category removes its budget from the active budget page', async ({
  page,
}) => {
  await page.goto('/categories');
  await page.getByRole('button', { name: 'Edit Food & dining' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Archive Category' }).click();

  await expect(page.getByRole('button', { name: 'Edit Food & dining' })).toHaveCount(0);
  await page.goto('/budget');
  await expect(page.locator('.budget-card').filter({ hasText: 'Food & dining' })).toHaveCount(0);
});

test('TX-05 transaction search filters descriptions without losing the list', async ({ page }) => {
  await addTransaction(page, { amount: 125, description: 'Coffee Market' });
  await addTransaction(page, { amount: 200, description: 'Book Store' });
  await page.goto('/transactions');
  const ledger = page.locator('.transaction-table');
  const search = page.getByRole('textbox', { name: 'Search transactions' });

  await search.fill('cOffEe');
  await expect(ledger).toContainText('Coffee Market');
  await expect(ledger).not.toContainText('Book Store');
  await search.fill('missing merchant');
  await expect(ledger).toContainText('No expenses for any category');
  await search.clear();
  await expect(ledger).toContainText('Coffee Market');
  await expect(ledger).toContainText('Book Store');
});

test('TX-13 transaction deletion requires confirmation and supports cancel', async ({ page }) => {
  await addTransaction(page, { amount: 125, description: 'Confirm delete QA' });
  const ledger = page.locator('.transaction-table');
  const remove = page.getByRole('button', { name: 'Delete Confirm delete QA' });

  page.once('dialog', (dialog) => dialog.dismiss());
  await remove.click();
  await expect(ledger).toContainText('Confirm delete QA');

  page.once('dialog', (dialog) => dialog.accept());
  await remove.click();
  await expect(ledger).not.toContainText('Confirm delete QA');
});

test('LOAN-02 card validation, balance, utilization and autopay persist', async ({ page }) => {
  await page.goto('/loans');
  await page.locator('.loans-heading').getByRole('button', { name: 'Add' }).click();

  await page.locator('input[name="institution"]').fill('QA Bank');
  await page.locator('input[name="name"]').fill('QA Card');
  const last4 = page.locator('input[name="last4"]');
  await last4.fill('123');
  await page.getByRole('button', { name: 'Save liability' }).click();
  expect(await last4.evaluate((input) => input.validity.patternMismatch)).toBe(true);

  await last4.fill('0123');
  await page.locator('input[name="balance"]').fill('500');
  await page.locator('input[name="limit"]').fill('1000');
  await page.locator('input[name="dueDate"]').fill('2099-01-15');
  await page.locator('input[name="autopay"]').check();
  await page.getByRole('button', { name: 'Save liability' }).click();

  const card = page.locator('.liability-card').filter({ hasText: 'QA Bank QA Card' });
  await expect(card).toContainText('··0123');
  await expect(card).toContainText('50.0% Utilized');
  await expect(card.getByRole('button', { name: 'Autopay: ON' })).toBeVisible();
  await card.getByRole('button', { name: 'Autopay: ON' }).click();
  await page.reload();
  await expect(
    page.locator('.liability-card').filter({ hasText: 'QA Bank QA Card' })
      .getByRole('button', { name: 'Autopay: OFF' }),
  ).toBeVisible();
});

test('LOAN-10 loan payment reduces balance and advances a month-end due date', async ({ page }) => {
  await page.goto('/loans');
  await page.locator('.loans-heading').getByRole('button', { name: 'Add' }).click();
  await page.getByRole('button', { name: 'Installment Loan' }).click();
  await page.locator('input[name="institution"]').fill('QA Lender');
  await page.locator('input[name="name"]').fill('QA Month-End Loan');
  await page.locator('input[name="balance"]').fill('1000');
  await page.locator('input[name="emi"]').fill('100');
  await page.locator('input[name="dueDate"]').fill('2099-01-31');
  await page.getByRole('button', { name: 'Save liability' }).click();

  const loan = page.locator('.loan-installment').filter({ hasText: 'QA Month-End Loan' });
  await loan.getByRole('button', { name: 'Log Payment' }).click();
  await page.getByRole('button', { name: 'Save payment' }).click();

  const savedLoan = await page.evaluate(async () => {
    const request = indexedDB.open('WealthFlowDB_local-demo');
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const read = db.transaction('liabilities').objectStore('liabilities').getAll();
    const liabilities = await new Promise((resolve, reject) => {
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    return liabilities.find((item) => item.name === 'QA Month-End Loan');
  });
  expect(savedLoan.currentBalance).toBe(90000);
  expect(savedLoan.nextDueDate).toBe('2099-02-28');
});

test('REP-03 reports switch between six and twelve months', async ({ page }) => {
  await page.goto('/reports');
  const sixMonths = page.getByRole('button', { name: '6M' });
  const twelveMonths = page.getByRole('button', { name: '12M' });

  await expect(sixMonths).toHaveClass(/selected/);
  await twelveMonths.click();
  await expect(twelveMonths).toHaveClass(/selected/);
  await sixMonths.click();
  await expect(sixMonths).toHaveClass(/selected/);
});

test('REP-06 REP-07 JSON and CSV exports preserve special characters', async ({ page }) => {
  const description = 'Comma, "quoted" merchant';
  await addTransaction(page, { amount: 12.34, description });
  await page.goto('/reports');

  const jsonDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const jsonDownload = await jsonDownloadPromise;
  const json = JSON.parse(await readFile(await jsonDownload.path(), 'utf8'));
  expect(json.some((transaction) => transaction.merchantRaw === description)).toBe(true);

  const csvDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const csvDownload = await csvDownloadPromise;
  const csv = await readFile(await csvDownload.path(), 'utf8');
  expect(csv).toContain('"Comma, ""quoted"" merchant"');
});

test('SET-01 SET-04 backup toggle and destination tabs stay synchronized', async ({
  page,
}) => {
  await page.goto('/settings');
  const backupTarget = await page.evaluate(() => localStorage.getItem('wf-backup-target'));
  const destinations = page.getByRole('group', { name: 'Backup destination' });
  const automaticBackupDescription = page.locator('#automatic-backup-status');
  const localDestination = destinations.getByRole('button', { name: 'This device' });
  const cloudDestination = destinations.getByRole('button', { name: 'Cloud backup' });
  const automaticBackup = page.getByRole('switch', { name: 'Enable automatic cloud backup' });
  const offlineData = page.getByRole('button', { name: 'Toggle offline data' });
  const autoBounds = await automaticBackup.evaluate((element) => {
    const { right, width } = element.getBoundingClientRect();
    return { right, width };
  });
  const offlineBounds = await offlineData.evaluate((element) => {
    const { right, width } = element.getBoundingClientRect();
    return { right, width };
  });

  await expect(localDestination).toHaveAttribute('aria-pressed', 'true');
  await expect(automaticBackup).toHaveAttribute('aria-checked', 'false');
  await expect(automaticBackupDescription).toHaveText(
    'Your data remains in local browser storage.',
  );
  expect(autoBounds.width).toBe(39);
  expect(offlineBounds.width).toBe(39);
  expect(Math.abs(autoBounds.right - offlineBounds.right)).toBeLessThan(1);

  await automaticBackup.click();
  await expect(automaticBackup).toHaveAttribute('aria-checked', 'true');
  await expect(cloudDestination).toHaveAttribute('aria-pressed', 'true');
  await expect(automaticBackupDescription).toHaveText(
    'Cloud backup is selected. Server connection is not configured yet.',
  );
  expect(await page.evaluate(() => localStorage.getItem('wf-auto-backup'))).toBe('on');

  await localDestination.click();
  await expect(localDestination).toHaveAttribute('aria-pressed', 'true');
  await expect(automaticBackup).toHaveAttribute('aria-checked', 'false');
  await expect(automaticBackupDescription).toHaveText(
    'Your data remains in local browser storage.',
  );
  expect(await page.evaluate(() => localStorage.getItem('wf-auto-backup'))).toBe('off');

  await cloudDestination.click();
  await expect(automaticBackup).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.reload();

  const restoredCloudSwitch = page.getByRole('switch', { name: 'Enable automatic cloud backup' });
  await expect(
    page.getByRole('group', { name: 'Backup destination' }).getByRole('button', {
      name: 'Cloud backup',
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(restoredCloudSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await restoredCloudSwitch.click();
  await expect(restoredCloudSwitch).toHaveAttribute('aria-checked', 'false');
  expect(backupTarget).toBe(null);
  expect(await page.evaluate(() => localStorage.getItem('wf-backup-target'))).toBe('local');
});

test('AUTH-02 invalid email is rejected by the login form', async ({ page }) => {
  await page.goto('/login');
  const email = page.getByRole('textbox', { name: 'Email address' });
  await email.fill('not-an-email');
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  expect(await email.evaluate((input) => input.validity.typeMismatch)).toBe(true);
});

test('PERF-01 ledger renders 200 persisted transactions within ten seconds', async ({ page }) => {
  await page.goto('/');
  const currentDate = new Date().toISOString().slice(0, 10);
  await page.evaluate(async (date) => {
    const request = indexedDB.open('WealthFlowDB_local-demo');
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction('transactions', 'readwrite');
    const store = tx.objectStore('transactions');
    for (let index = 0; index < 200; index++) {
      store.put({
        id: `load-${index}`,
        userId: 'local-demo',
        type: 'expense',
        amount: 100,
        currency: 'INR',
        merchantRaw: `Load transaction ${index}`,
        merchantNormalized: `load transaction ${index}`,
        categoryId: 'food',
        date,
        timestamp: Date.now() + index,
        note: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }, currentDate);

  const started = Date.now();
  await page.goto('/transactions');
  await expect(page.locator('.ledger-heading .quiet-badge')).toHaveText('200 transactions');
  expect(Date.now() - started).toBeLessThan(10_000);
});

test('REC-01 monthly recurring transaction saves and creates each due occurrence only once', async ({
  page,
}) => {
  await page.goto('/transactions');
  await page.getByRole('button', { name: /Add transaction/ }).click();
  await page.locator('input[name="amount"]').fill('42.50');
  await page.locator('input[name="description"]').fill('QA monthly water bill');
  await page.getByLabel('Repeat monthly').check();
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.locator('form.modal')).toBeHidden();

  const today = new Date().toISOString().slice(0, 10);
  const rootId = await page.evaluate(async () => {
    const request = indexedDB.open('WealthFlowDB_local-demo');
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const read = db.transaction('transactions').objectStore('transactions').getAll();
    const rows = await new Promise((resolve, reject) => {
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    return rows.find((row) => row.merchantRaw === 'QA monthly water bill' && row.isRecurring)?.id;
  });
  expect(rootId).toBeTruthy();

  await page.evaluate(
    async ({ id, nextDate }) => {
      const request = indexedDB.open('WealthFlowDB_local-demo');
      const db = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const transaction = db.transaction('transactions', 'readwrite');
      const store = transaction.objectStore('transactions');
      const root = await new Promise((resolve, reject) => {
        const read = store.get(id);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      store.put({ ...root, recurrenceNextDate: nextDate });
      await new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
    },
    { id: rootId, nextDate: today },
  );

  await page.reload();
  const occurrenceCount = async () =>
    page.evaluate(async (id) => {
      const request = indexedDB.open('WealthFlowDB_local-demo');
      const db = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const read = db.transaction('transactions').objectStore('transactions').getAll();
      const rows = await new Promise((resolve, reject) => {
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      return rows.filter((row) => row.recurringFromId === id).length;
    }, rootId);
  await expect.poll(occurrenceCount).toBe(1);
  await page.reload();
  await expect.poll(occurrenceCount).toBe(1);
});

test('REC-02 monthly recurrence clamps month-end dates and stops at its end date', async ({ page }) => {
  await page.goto('/transactions');
  await page.getByRole('button', { name: /Add transaction/ }).click();
  await page.locator('input[name="amount"]').fill('75');
  await page.locator('input[name="description"]').fill('QA recurring leap date');
  await page.locator('input[name="date"]').fill('2024-01-31');
  await page.getByLabel('Repeat monthly').check();
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.locator('form.modal')).toBeHidden();

  const rootId = await page.evaluate(async () => {
    const request = indexedDB.open('WealthFlowDB_local-demo');
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const read = db.transaction('transactions').objectStore('transactions').getAll();
    const rows = await new Promise((resolve, reject) => {
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    const root = rows.find((row) => row.merchantRaw === 'QA recurring leap date');
    return { id: root?.id, nextDate: root?.recurrenceNextDate };
  });
  expect(rootId.nextDate).toBe('2024-02-29');

  await page.evaluate(
    async ({ id, nextDate, endDate }) => {
      const request = indexedDB.open('WealthFlowDB_local-demo');
      const db = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const transaction = db.transaction('transactions', 'readwrite');
      const store = transaction.objectStore('transactions');
      const root = await new Promise((resolve, reject) => {
        const read = store.get(id);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      store.put({ ...root, recurrenceNextDate: nextDate, recurrenceEndDate: endDate });
      await new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
    },
    { id: rootId.id, nextDate: '2024-02-29', endDate: '2024-03-31' },
  );
  await page.reload();
  const recurringState = () =>
    page.evaluate(async (id) => {
      const request = indexedDB.open('WealthFlowDB_local-demo');
      const db = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const read = db.transaction('transactions').objectStore('transactions').getAll();
      const rows = await new Promise((resolve, reject) => {
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      return {
        active: rows.find((row) => row.id === id)?.isRecurring,
        occurrences: rows
          .filter((row) => row.recurringFromId === id)
          .map((row) => row.date)
          .sort(),
      };
    }, rootId.id);
  await expect.poll(async () => (await recurringState()).active).toBe(false);
  const state = await recurringState();
  expect(state.occurrences).toEqual(['2024-02-29', '2024-03-31']);
});
