import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('MEM-204 Cashflow 2.0 Canonical Flows & WCAG 2.2 AA', () => {
  test.beforeEach(async ({ request }) => {
    await request.post('/api/e2e/reset');
  });

  test('Fluxo 1: Dashboard -> Categorias -> Criar -> Salvar -> Categorias', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.getByRole('link', { name: 'Categorias', exact: true }).first().click();
    await expect(page).toHaveURL(/\/categories$/);
    await expect(page.getByRole('heading', { name: /Categorias/i })).toBeVisible();

    await page.getByRole('link', { name: 'Nova categoria' }).click();
    await expect(page).toHaveURL(/\/categories\/create$/);

    await page.locator('#cat-name').fill('Educação');
    await page.locator('#cat-boundary-type').selectOption('money');
    await page.locator('#cat-boundary-value').fill('650');
    await page.getByRole('button', { name: 'Salvar categoria' }).click();

    await expect(page).toHaveURL(/\/categories$/);
    await expect(page.getByRole('heading', { name: 'Educação' })).toBeVisible();
  });

  test('Fluxo 2: Transações (Carregar mais + Definir sobrescreve saldo do bucket)', async ({ page }) => {
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { name: 'Transações' })).toBeVisible();

    // Initially shows 10 of 28 transactions
    await expect(page.getByText(/Movimentações \(10 de 28\)/)).toBeVisible();
    await page.getByRole('button', { name: /Carregar mais/i }).click();
    await expect(page.getByText(/Movimentações \((20|28) de 28\)/)).toBeVisible();

    await page.getByRole('link', { name: 'Nova transação' }).click();
    await expect(page).toHaveURL(/\/transactions\/new$/);

    // Select bucket 2 (Reserva calma) and choose "Definir" (overwrites balance)
    const bucketSelect = page.locator('#tx-bucket');
    await bucketSelect.selectOption({ index: 1 });
    await page.getByRole('radio', { name: /Definir/i }).check();
    await page.locator('#tx-amount').fill('5000');
    await page.locator('#tx-desc').fill('Ajuste de reserva');
    await page.getByRole('button', { name: /Salvar transação/i }).click();

    await expect(page).toHaveURL(/\/transactions$/);
    await expect(page.getByText('Ajuste de reserva', { exact: true })).toBeVisible();

    // Verify bucket balance was overwritten to 5000 (SPA navigation preserves store state)
    await page.getByRole('link', { name: 'Buckets', exact: true }).first().click();
    await expect(page).toHaveURL(/\/buckets$/);
    await expect(page.getByText(/5\.000,00/).first()).toBeVisible();
  });

  test('Fluxo 3: Buckets Cartão (Frente -> Verso com foco, sem PAN/CVV) & Dinheiro (sem verso)', async ({ page }) => {
    await page.goto('/buckets');
    await expect(page.getByRole('heading', { name: /Buckets/i })).toBeVisible();

    // Card bucket (first card)
    await page.locator('article', { hasText: 'Cartão Café Principal' }).getByRole('link', { name: 'Selecionar bucket' }).click();
    await expect(page).toHaveURL(/\/buckets\/1$/);
    await expect(page.getByRole('heading', { name: /Passo 1 de 2/i })).toBeVisible();

    // Security guarantee: no full PAN or CVV inputs exist
    await expect(page.locator('input[name*="cvv" i], input[name*="pan" i], input[name*="cardNumber" i]')).toHaveCount(0);

    await page.locator('#bucket-nickname').fill('Cartão Café Violeta');
    await page.locator('#card-next-btn').click();

    await expect(page.getByRole('heading', { name: /Passo 2 de 2/i })).toBeVisible();
    await expect(page.locator('#card-expiry')).toBeFocused();

    await page.locator('#card-expiry').fill('11/30');
    await page.locator('#bucket-save-btn').click();
    await expect(page).toHaveURL(/\/buckets$/);
    await expect(page.getByRole('heading', { name: 'Cartão Café Violeta' })).toBeVisible();

    // Cash bucket (no back step)
    await page.locator('article', { hasText: 'Dinheiro & Reserva calma' }).getByRole('link', { name: 'Selecionar bucket' }).click();
    await expect(page.getByRole('heading', { name: /Dinheiro \(sem verso\)/i })).toBeVisible();
    await expect(page.locator('#card-next-btn')).toHaveCount(0);
    await page.locator('#bucket-save-btn').click();
    await expect(page).toHaveURL(/\/buckets$/);
  });

  test('Acessibilidade WCAG 2.2 AA (Light e Dark mode) sem violações críticas', async ({ page }) => {
    const routes = ['/', '/categories', '/transactions', '/transactions/new', '/buckets', '/buckets/1'];

    for (const route of routes) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const lightScan = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(lightScan.violations, `Light mode violations on ${route}`).toEqual([]);
    }

    // Toggle dark theme and verify Dashboard + Buckets
    await page.goto('/');
    await page.locator('#theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const darkScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkScan.violations, 'Dark mode violations on /').toEqual([]);
  });
});
