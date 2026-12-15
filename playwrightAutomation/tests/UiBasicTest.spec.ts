import { test, expect } from "@playwright/test";

test("creating browser with context", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  // selectors
  const usernameInput = page.locator("#username");
  const passwordInput = page.locator("#password");
  const cardTitles = page.locator(".card-body .card-title a");

  await page.goto("https://rahulshettyacademy.com/loginpagePractise");
  await usernameInput.fill("hello@thunderbird.com");
  await passwordInput.fill("1234");
  await page.locator("#signInBtn").click();
  const message = await page.locator(".alert").textContent();

  expect(message).toContain("Incorrect");

  // await page.locator("#username").clear()
  // await page.locator("#password").clear()

  await usernameInput.fill("rahulshettyacademy");
  await passwordInput.fill("Learning@830$3mK2");

  const allTittles = await cardTitles.allTextContents();
  console.log(allTittles);
});

test("default page playwright test", async ({ page }) => {
  await page.goto("https://www.google.com");

  const title = await page.title();
  expect(title).toEqual("Google");
});

test("Check element visibility", async ({ page }) => {
  await page.goto("https://rahulshettyacademy.com/AutomationPractice/");

  await expect(page.locator("#displayed-text")).toBeVisible();
  await page.locator("#hide-textbox").click();
  await expect(page.locator("#displayed-text")).toBeVisible();
});

test("Popup validations", async ({ page }) => {
  await page.goto("https://rahulshettyacademy.com/AutomationPractice/");

  page.on("dialog", (dialog) => dialog.accept());
  await page.locator("#confirmbtn").click();

  page.on("dialog", (dialog) => dialog.dismiss());
  await page.locator("#confirmbtn").click();
});

test("Hover over element", async ({ page }) => {
  await page.goto("https://rahulshettyacademy.com/AutomationPractice/");

  await page.locator("#mousehover").hover();

  await expect(page.locator(".mouse-hover-content")).toBeVisible();
});

test("Handling Iframes", async ({ page }) => {

  await page.goto("https://rahulshettyacademy.com/AutomationPractice/");

  const courseIframe = page.frameLocator("#courses-iframe");

  await courseIframe?.locator('a[href="learning-path"]').visible().click();
  await expect(courseIframe?.locator("h1")).toHaveText("LEARNING PATHS");
});
