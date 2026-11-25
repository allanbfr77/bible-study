import { expect, test, type Page } from '@playwright/test';

const PASS = 'teste um dois tres';

async function unlock(page: Page) {
  await page.goto('./');
  await page.getByLabel('Digite sua frase-senha').fill(PASS);
  await page.getByRole('button', { name: 'Liberar a Bíblia' }).click();
  await expect(page.getByRole('link', { name: /Continuar leitura/ })).toBeVisible();
}

test('unlock, read 2 Reis 5 and go to the next chapter', async ({ page }) => {
  await unlock(page);
  await page.goto('./#/biblia/12/5');
  await expect(page.getByRole('heading', { level: 1, name: '2 Reis 5' })).toBeVisible();
  await expect(page.getByTestId('verse-1')).toContainText('Frase de teste 12.5.1');
  await page.getByRole('link', { name: /Próximo capítulo/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: '2 Reis 6' })).toBeVisible();
});

test('rejects a wrong passphrase', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Digite sua frase-senha').fill('frase errada mas bem longa');
  await page.getByRole('button', { name: 'Liberar a Bíblia' }).click();
  await expect(page.getByRole('alert')).toContainText('Frase-senha incorreta');
});

test('search a word and open the result', async ({ page, isMobile }) => {
  await unlock(page);
  if (isMobile) await page.getByRole('link', { name: 'Buscar' }).click();
  const box = page.getByRole('searchbox').filter({ visible: true }).first();
  await box.fill('marcador');
  await box.press('Enter');
  const results = page.getByRole('list', { name: 'Resultados da busca' });
  await expect(results.getByRole('listitem')).toHaveCount(1);
  await results.getByRole('link', { name: 'João 3:16' }).click();
  await expect(page.getByTestId('verse-16')).toHaveClass(/highlight/);
});

test('works offline after the first visit', async ({ page, context }) => {
  await unlock(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.goto('./#/biblia/19/23');
  await expect(page.getByRole('heading', { level: 1, name: 'Salmos 23' })).toBeVisible();
  await page.goto('./#/busca?q=marcador');
  await expect(page.getByRole('list', { name: 'Resultados da busca' }).getByRole('listitem')).toHaveCount(1);
  await context.setOffline(false);
});

test('switches to dark theme from the reader (desktop and phone)', async ({ page }) => {
  await unlock(page);
  await page.goto('./#/biblia/12/5');
  await page.getByRole('button', { name: 'Ajustes de leitura' }).click();
  await page.getByRole('group', { name: 'Ajustes de leitura' }).getByLabel('Tema').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('chapter navigation takes under 200 ms', async ({ page }) => {
  await unlock(page);
  await page.goto('./#/biblia/12/5');
  await expect(page.getByRole('heading', { level: 1, name: '2 Reis 5' })).toBeVisible();
  const ms = await page.evaluate(async () => {
    const t0 = performance.now();
    (document.querySelector('a[href="#/biblia/12/6"]') as HTMLAnchorElement).click();
    await new Promise<void>((resolve) => {
      const check = () => (document.querySelector('h1')?.textContent === '2 Reis 6' ? resolve() : requestAnimationFrame(check));
      check();
    });
    return performance.now() - t0;
  });
  expect(ms).toBeLessThan(200);
});

test('an updated Bible is fetched past the stale service-worker cache', async ({ page }) => {
  const { copyFileSync, mkdirSync } = await import('node:fs');
  mkdirSync('e2e/.dist-original', { recursive: true });
  for (const f of ['ara.bin', 'ara.bin.sha256']) copyFileSync(`e2e/.dist/data/${f}`, `e2e/.dist-original/${f}`);
  try {
    await unlock(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    // Em produção o pacote antigo fica no cache do service worker; aqui forçamos o mesmo estado.
    await page.evaluate(async () => {
      await (await fetch('data/ara.bin')).arrayBuffer();
    });
    await page.goto('./#/biblia/12/5');
    await expect(page.getByTestId('verse-1')).toContainText('Frase de teste 12.5.1');
    for (const f of ['ara.bin', 'ara.bin.sha256']) copyFileSync(`e2e/.dist-update/${f}`, `e2e/.dist/data/${f}`);
    await page.reload();
    await page.getByLabel('Digite sua frase-senha').fill(PASS);
    await page.getByRole('button', { name: 'Liberar a Bíblia' }).click();
    await page.goto('./#/biblia/12/5');
    await expect(page.getByTestId('verse-1')).toContainText('Frase ATUALIZADA de 2 Reis 5:1.');
  } finally {
    for (const f of ['ara.bin', 'ara.bin.sha256']) copyFileSync(`e2e/.dist-original/${f}`, `e2e/.dist/data/${f}`);
  }
});
