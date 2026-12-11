import { expect, Page, test } from "@playwright/test";

const userData = {
  firstName: "John",
  lastName: "doe",
  phone: "+91 98765 43210",
  email: "john.doe12@example.com",
  password: "Password@123!",
};

function getNextYearDate() {
  const eventDate = new Date();
  eventDate.setFullYear(eventDate.getFullYear() + 1);
  return eventDate.toISOString().substring(0, 16);
}

async function loginHelper(page: Page) {
  await page.goto("");
  // Step 1 — Login
  await page.getByLabel("Email").fill(userData.email);
  await page.getByLabel("Password").fill(userData.password);
  await page.getByRole("button", { name: "Sign In" }).click();
}

// https://eventhub.rahulshettyacademy.com/login

test("should first", async ({ page }) => {
  const BASE_URL = "https://eventhub.rahulshettyacademy.com";

  let eventList;
  const eventTitle = `Test Event${Date.now()}`;
  let seatsBeforeBooking;

  loginHelper(page);
  await expect(page.getByRole("link", { name: "Browse Events", exact: true })).toBeVisible();
  // Step 2 — Create a new event
  await page.getByRole("button", { name: "Admin" }).click();
  await page.locator("nav a[href='/admin/events']").click();
  await page.getByTestId("event-title-input").fill(eventTitle);
  await page.getByRole("textbox", { name: "Describe the event…" }).fill("This is a test event");
  await page.getByRole("textbox", { name: "City*" }).fill("New York");
  await page.getByRole("textbox", { name: "Venue*" }).fill("Test Venue");
  await page.getByRole("textbox", { name: "Event Date & Time*" }).fill(getNextYearDate());
  await page.getByRole("spinbutton", { name: "Price ($)*" }).fill("100");
  await page.getByRole("spinbutton", { name: "Total Seats*" }).fill("50");
  await page.getByTestId("add-event-btn").click();

  await expect(page.getByText("Event created!")).toBeVisible();
  await expect(page.getByText("Event created!")).toBeEnabled();

  // Step 3 — Find the event card and capture seats

  await page.getByTestId("nav-events").click();
  await page.getByTestId("event-card").first().waitFor({ state: "visible" });

  eventList = await page.getByTestId("event-card").all();
  for (const event of eventList) {
    const cardTitle = (await event.locator("a h3").textContent())?.trim();

    if (cardTitle === eventTitle) {
      await expect(event).toBeVisible();

      const seatsText = await event.getByText("seats available").textContent();
      seatsBeforeBooking = Number(seatsText?.replace(/\D/g, ""));

      await event.getByTestId("book-now-btn").click();
      break;
    }
  }

  //Step 4 and 5 — Fill booking form
  await expect(page.locator("#ticket-count")).toHaveText("1");
  await page.getByRole("textbox", { name: "Full Name*" }).fill("John");
  await page.getByTestId("customer-email").fill("john.doe12@example.com");
  await page.getByRole("textbox", { name: "Phone Number*" }).fill("+91 98765 43210");
  await page.getByRole("button", { name: "Confirm Booking" }).click();

  // Step 6 — Verify booking confirmation
  await expect(page.locator(".booking-ref")).toBeVisible();
  const bookingRef = await page.locator(".booking-ref").textContent();

  // Step 7 — Verify in My Bookings
  await page.locator('[data-testid="nav-bookings"]').click();
  await page.waitForURL("**\/bookings");
  await expect(page.url()).toBe(`${BASE_URL}/bookings`);

  await page.waitForSelector("#booking-card");
  const bookingCards = await page.locator("#booking-card").all();

  for (const card of bookingCards) {
    const cardRef = (await card.locator(".booking-ref").textContent())?.trim();

    if (bookingRef?.trim() === cardRef) {
      await expect(card).toBeVisible();
      await expect(card.locator("h3")).toHaveText(eventTitle);
      break;
    }
  }

  // Step 8 — Verify seat reduction
  await page.getByTestId("nav-events").click();
  await page.getByTestId("event-card").first().waitFor({ state: "visible" });

  eventList = await page.getByTestId("event-card").all();
  for (const event of eventList) {
    const cardTitle = (await event.locator("a h3").textContent())?.trim();

    if (cardTitle === eventTitle) {
      await expect(event).toBeVisible();

      await page.waitForTimeout(5000);

      const seatsText = await event.getByText("seats available").textContent();
      const seatsAfterBooking = Number(seatsText?.replace(/\D/g, ""));

      await expect(seatsAfterBooking).toBe(seatsBeforeBooking! - 1);
      break;
    }
  }
});

test("Single ticket booking is eligible for refund", async ({ page }) => {
  //   Step 1 — Login
  // - Call your login helper

  await loginHelper(page);

  // Step 2 — Book first event with 1 ticket (default)
  // - Navigate to /events
  // - Click Book Now on the very first event card (locate data-testid="event-card" → first → data-testid="book-now-btn")
  // - Fill Full Name, Email (your email), Phone
  // - Click confirm button (.confirm-booking-btn)

  await page.locator("#nav-events").click();
  await page.locator("#event-card").first().locator("#book-now-btn").click();
  await page.getByRole("textbox", { name: "Full Name*" }).fill("John");
  await page.getByTestId("customer-email").fill("john.doe12@example.com");
  await page.getByRole("textbox", { name: "Phone Number*" }).fill("+91 98765 43210");
  await page.locator(".confirm-booking-btn").click();

  // Step 3 — Navigate to booking detail
  // - Click View My Bookings link
  // - Assert URL is /bookings
  // - Click the first View Details link
  // - Assert: text Booking Information is visible on the page
  await page.locator("#nav-bookings").click();
  await page.locator("#booking-card button").first().waitFor({ state: "visible" });

  expect(page.url()).toBe("https://eventhub.rahulshettyacademy.com/bookings");

  await page.locator("#booking-card button").first().click();
  await page.waitForSelector("h2");
  const isBookingInformationVisible = await page
    .getByText("Booking Information", { exact: true })
    .isVisible();
  expect(isBookingInformationVisible).toBeTruthy();

  // Step 4 — Validate booking ref
  // - Read booking ref from page
  // - Read event title from h1
  // - Assert validation : "first character of booking ref equals first character of event title"
  const bookingRef = await page
    .getByText("confirmed", { exact: true })
    .locator("..")
    .locator("span")
    .first()
    .innerText();

  const title = await page.locator("h1").innerText();

  expect(bookingRef.trim()).not.toBe("");
  expect(title.trim()).not.toBe("");
  expect(bookingRef.trim().at(0)).toBe(title.trim().at(0));

  // Step 5 — Check refund eligibility
  // - Click the Check Refund Eligibility button
  // - Assert: spinner element (#refund-spinner) is immediately visible
  // - Assert: spinner is no longer visible within 6 seconds
  await page.locator("#check-refund-btn").click();
  await expect(page.locator("#refund-spinner")).toBeVisible();
  await expect(page.locator("#refund-spinner")).toBeHidden({ timeout: 6000 });

  // Step 6 — Validate result
  // - Locate result element by id #refund-result
  // - Assert it is visible
  // - Assert it contains text Eligible for refund
  // - Assert it contains text Single-ticket bookings qualify for a full refund
  const refundResult = page.locator("#refund-result");

  await expect(refundResult).toBeVisible();
  await expect(refundResult).toContainText("Eligible for refund");
  await expect(refundResult).toContainText("Single-ticket bookings qualify for a full refund");
});

test("Group ticket booking is NOT eligible for refund", async ({ page }) => {
  // Steps 1–2 — Same as Test 1, except after navigating to the event detail page, click the + button twice to increase quantity to 3 before filling the form
  // - Locate the increment button with button:has-text("+") and click it twice

  await loginHelper(page);
  await page.locator("#nav-events").click();
  await page.locator("#event-card").first().locator("#book-now-btn").click();
  await page.locator('button:has-text("+")').click({ clickCount: 2 });

  await page.getByRole("textbox", { name: "Full Name*" }).fill("John");
  await page.getByTestId("customer-email").fill("john.doe12@example.com");
  await page.getByRole("textbox", { name: "Phone Number*" }).fill("+91 98765 43210");
  await page.locator(".confirm-booking-btn").click();

  // Steps 3–5 — Identical to Test 1
  // Step 3 — Navigate to booking detail
  await page.locator("#nav-bookings").click();
  await page.locator("#booking-card button").first().waitFor({ state: "visible" });

  expect(page.url()).toBe("https://eventhub.rahulshettyacademy.com/bookings");

  await page.locator("#booking-card button").first().click();
  await page.waitForSelector("h2");
  const isBookingInformationVisible = await page
    .getByText("Booking Information", { exact: true })
    .isVisible();
  expect(isBookingInformationVisible).toBeTruthy();

  // Step 4 — Validate booking ref
  const bookingRef = await page
    .getByText("confirmed", { exact: true })
    .locator("..")
    .locator("span")
    .first()
    .innerText();

  const title = await page.locator("h1").innerText();

  expect(bookingRef.trim()).not.toBe("");
  expect(title.trim()).not.toBe("");
  expect(bookingRef.trim().at(0)).toBe(title.trim().at(0));

  // Step 5 — Check refund eligibility
  await page.locator("#check-refund-btn").click();
  await expect(page.locator("#refund-spinner")).toBeVisible();
  await expect(page.locator("#refund-spinner")).toBeHidden({ timeout: 6000 });

  await expect(page.locator("#refund-result span")).toHaveText(
    "Not eligible for refund. Group bookings (3 tickets) are non-refundable.",
  );
});
