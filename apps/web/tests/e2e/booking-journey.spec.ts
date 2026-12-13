import { expect, test } from '@playwright/test';

test.describe('Stagecraft End-to-End Journeys', () => {
  test('complete user journey: register, browse, search, book, verify seats, cancel, restore, and re-login', async ({
    page,
  }) => {
    const uniqueEmail = `e2e.user.${Date.now()}@example.com`;
    const password = 'UserPass!2026';

    await page.goto('/');
    await expect(page.getByText(/curated live concerts/i)).toBeVisible();

    // Register
    await page.getByRole('link', { name: /create account/i }).click();
    await page.getByLabel(/full name/i).fill('E2E Theatre Patron');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();

    const primaryNav = page.getByRole('navigation', { name: 'Primary Navigation' });
    await expect(page).toHaveURL('/');
    await expect(primaryNav.getByRole('link', { name: /my bookings/i })).toBeVisible();

    // Search for Nocturne event
    await page.getByPlaceholder(/search events, venues, or codes/i).fill('Nocturne');
    const eventHeading = page.getByRole('heading', { name: /nocturne symphony under the dome/i });
    await expect(eventHeading).toBeVisible();
    await eventHeading.click();

    // Verify details and initial seat count
    await expect(page).toHaveURL(/\/events\//);
    const availabilityLine = page.locator('text=/\\d+ \\/ \\d+ remaining/');
    await expect(availabilityLine).toBeVisible();
    const initialText = await availabilityLine.innerText();
    const initialAvailable = Number.parseInt(initialText.split('/')[0].trim(), 10);

    // Book 2 tickets
    await page.getByRole('button', { name: /book tickets/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /increase tickets/i }).click();
    await page.getByRole('button', { name: /confirm booking/i }).click();

    await expect(page.getByText(/your seats are reserved/i)).toBeVisible();
    await page.getByRole('button', { name: /done/i }).click();

    // Verify seats decreased by 2
    await expect(page.getByText(`${initialAvailable - 2} /`)).toBeVisible();

    // Navigate to My Bookings and cancel
    await primaryNav.getByRole('link', { name: /my bookings/i }).click();
    await expect(page).toHaveURL('/bookings');
    await expect(page.getByText(/nocturne symphony under the dome/i).first()).toBeVisible();

    await page
      .getByRole('button', { name: /cancel booking/i })
      .first()
      .click();
    await expect(page.getByText(/confirm cancellation/i)).toBeVisible();
    await page.getByRole('button', { name: /yes, cancel booking/i }).click();

    await expect(page.getByText(/booking cancelled and tickets have been returned/i)).toBeVisible();
    await expect(page.getByText('CANCELLED').first()).toBeVisible();

    // Verify seats restored on event details
    await page
      .getByRole('link', { name: /nocturne symphony under the dome/i })
      .first()
      .click();
    await expect(page.getByText(`${initialAvailable} /`)).toBeVisible();

    // Sign out and log back in
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.getByRole('link', { name: /sign in/i }).click();
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL('/');
    await expect(primaryNav.getByRole('link', { name: /my bookings/i })).toBeVisible();
  });

  test('complete administrator journey: login, create event, edit event, add seats, and delete event', async ({
    page,
  }) => {
    const code = `E2E-${Date.now().toString().slice(-6)}`;
    const originalTitle = `E2E Chamber Showcase ${code}`;
    const updatedTitle = `${originalTitle} Revised`;

    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('admin@stagecraft.events');
    await page.getByLabel(/^password$/i).fill('ChangeMeAdmin!2026');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL('/admin');
    await expect(page.getByRole('heading', { name: /event inventory/i })).toBeVisible();

    // Create event
    await page.getByRole('link', { name: /create event/i }).click();
    await expect(page).toHaveURL('/admin/events/new');

    await page.getByLabel(/event code/i).fill(code);
    await page.getByLabel(/event title/i).fill(originalTitle);
    await page.getByLabel(/venue/i).fill('Royal Opera House, Mumbai');
    await page.getByLabel(/category/i).selectOption('THEATRE');
    await page.getByLabel(/start date/i).fill('2027-03-15T19:00');
    await page.getByLabel(/ticket price/i).fill('1800');
    await page.getByLabel(/total seats/i).fill('50');
    await page
      .getByLabel(/description/i)
      .fill('An automated end-to-end verification event for Stagecraft.');
    await page.getByRole('button', { name: /publish event/i }).click();

    await expect(page).toHaveURL('/admin');
    const row = page.locator('tr', { hasText: code });
    await expect(row).toBeVisible();
    await expect(row).toContainText('50 / 50 avail');

    // Edit event
    await row.getByRole('link', { name: /edit/i }).click();
    await page.getByLabel(/event title/i).fill(updatedTitle);
    await page.getByRole('button', { name: /save changes/i }).click();

    await expect(page).toHaveURL('/admin');
    const updatedRow = page.locator('tr', { hasText: code });
    await expect(updatedRow).toContainText(updatedTitle);

    // Add 25 seats
    await updatedRow.getByRole('button', { name: /add seats/i }).click();
    await page.getByLabel(/seats to add/i).fill('25');
    await page.getByRole('button', { name: /confirm seats/i }).click();
    await expect(updatedRow).toContainText('75 / 75 avail');

    // Delete event
    await updatedRow.getByRole('button', { name: /delete/i }).click();
    await page.getByRole('button', { name: /confirm delete/i }).click();
    await expect(page.locator('tr', { hasText: code })).toHaveCount(0);

    // Verify it no longer appears in public discovery
    await page.goto('/');
    await page.getByPlaceholder(/search events, venues, or codes/i).fill(code);
    await expect(page.getByText(/no events match your filters/i)).toBeVisible();
  });
});
