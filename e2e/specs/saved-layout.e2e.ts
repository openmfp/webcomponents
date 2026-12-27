import {
  openEditCardsDialog,
  saveEditCards,
  toggleCard,
} from '../utils/edit-cards';
import { orderByDom, slotOf } from '../utils/grid';
import { enterEditMode, openHarness } from '../utils/harness';
import { readSaved, resetSaved, saveEdit } from '../utils/saved';
import { expect, test } from '@playwright/test';

test.describe('Saved layout', () => {
  test('save, reload with the saved layout as savedLayout: the dashboard shows the saved cards at their saved slots', async ({
    page,
  }) => {
    await openHarness(page, '/?persist');
    await enterEditMode(page);

    await page.locator('[data-testid="dashboard-card-e2e-b-remove"]').click();
    await expect(page.locator('.grid-stack-item[gs-id="e2e-b"]')).toHaveCount(
      0,
    );
    await openEditCardsDialog(page);
    await toggleCard(page, 'e2e-f');
    await saveEditCards(page);
    await expect(page.locator('.grid-stack-item[gs-id="e2e-f"]')).toBeVisible();

    await resetSaved(page);
    await saveEdit(page);
    const layout = await readSaved(page);
    expect(layout.version).toBe(1);
    expect(layout.removed).toEqual(['e2e-b']);
    expect(layout.cards.map((card) => card.id)).toContain('e2e-f');
    expect(layout.cards.map((card) => card.id)).not.toContain('e2e-b');

    const orderBeforeReload = await orderByDom(page);
    const slotsBeforeReload = await Promise.all(
      orderBeforeReload.map((id) => slotOf(page, id)),
    );

    await page.reload();
    await openHarness(page, '/?persist');

    await expect.poll(() => orderByDom(page)).toEqual(orderBeforeReload);
    const slotsAfterReload = await Promise.all(
      orderBeforeReload.map((id) => slotOf(page, id)),
    );
    expect(slotsAfterReload).toEqual(slotsBeforeReload);
    for (const card of layout.cards) {
      expect(await slotOf(page, card.id)).toMatchObject({
        x: card.x,
        y: card.y,
      });
    }

    await enterEditMode(page);
    await expect(page.locator('.mfp-dashboard__unsaved-changes')).toHaveCount(
      0,
    );
  });

  test('setting the removed cards property logs the migration error', async ({
    page,
  }) => {
    await openHarness(page);
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.locator('#dash').evaluate((element) => {
      (element as HTMLElement & { cards: unknown[] }).cards = [];
    });

    await expect
      .poll(() => errors)
      .toContainEqual(expect.stringContaining('"cards" was removed in 3.0.0'));
    expect(errors.join('\n')).toContain(
      'https://github.com/openmfp/webcomponents/blob/main/docs/migration-3.0.md',
    );
    await expect(page.locator('.grid-stack-item[gs-id="e2e-a"]')).toBeVisible();
  });
});
