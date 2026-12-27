import { expect, test } from '@playwright/test';

test('a visitor sees the four approval gates', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Four approval gates' })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(4);
  await expect(page.getByText('Are we building the right thing?')).toBeVisible();
});
