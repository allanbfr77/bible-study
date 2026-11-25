import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const PASS = 'teste um dois tres';

async function unlock(page: Page) {
  await page.goto('./');
  await page.getByLabel('Digite sua frase-senha').fill(PASS);
  await page.getByRole('button', { name: 'Liberar a Bíblia' }).click();
  await expect(page.getByRole('link', { name: /Continuar leitura/ })).toBeVisible();
}

async function highlightAndNote(page: Page) {
  await page.goto('./#/biblia/12/5');
  await page.getByTestId('verse-2').click();
  const bar = page.getByRole('toolbar', { name: 'Ações dos versículos selecionados' });
  await bar.getByRole('button', { name: 'Marcar de amarelo' }).click();
  await expect(page.getByTestId('verse-2')).toHaveAttribute('data-highlight', 'amarelo');
  await page.getByTestId('verse-4').click();
  await page.getByTestId('verse-6').click();
  await bar.getByRole('button', { name: 'Anotar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Anotação — 2 Reis 5:4-6' });
  await dialog.getByLabel('Texto da anotação').fill('Minha anotação de teste');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByTestId('verse-5').getByRole('img', { name: 'Tem anotação' })).toBeVisible();
}

test('highlight and note survive a reload', async ({ page }) => {
  await unlock(page);
  await highlightAndNote(page);
  await page.reload();
  await expect(page.getByTestId('verse-2')).toHaveAttribute('data-highlight', 'amarelo');
  await expect(page.getByTestId('verse-4').getByRole('img', { name: 'Tem anotação' })).toBeVisible();
});

test('marking a chapter as read updates the home progress', async ({ page }) => {
  await unlock(page);
  await expect(page.getByText('Progresso: 0 de 1.189 capítulos (0%)')).toBeVisible();
  await page.goto('./#/biblia/12/5');
  await page.getByRole('button', { name: 'Marcar como lido' }).click();
  await expect(page.getByRole('button', { name: 'Lido ✓' })).toBeVisible();
  await page.goto('./#/');
  await expect(page.getByText('Progresso: 1 de 1.189 capítulos (0%)')).toBeVisible();
});

test('first use: confirm 2 Reis 1 marks 313 chapters', async ({ page }) => {
  await unlock(page);
  const card = page.getByRole('region', { name: 'Onde você parou na leitura?' });
  await card.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Progresso: 313 de 1.189 capítulos (26%)')).toBeVisible();
});

test('personal data works offline', async ({ page, context }) => {
  await unlock(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await highlightAndNote(page);
  await context.setOffline(false);
});

test('export downloads a backup file', async ({ page }) => {
  await unlock(page);
  await highlightAndNote(page);
  await page.goto('./#/notas');
  await page.getByRole('tab', { name: 'Meus dados' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar meus dados' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^formacao-biblica-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(readFileSync((await download.path())!, 'utf8'));
  expect(data.app).toBe('formacao-biblica');
  expect(data.notes).toHaveLength(1);
  expect(data.highlights).toHaveLength(1);
});
