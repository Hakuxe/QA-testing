import { test, expect, request, BrowserContext } from "@playwright/test";

const userData = {
  firstName: "John",
  lastName: "doe",
  phone: "1234567890",
  email: "john.doe12@example.com",
  password: "Password@123!",
};

let pageWithContext: BrowserContext;

test.beforeAll(async ({ browser }) => {
  const browserContext = await browser.newContext();
  const page = await browserContext.newPage();

  // Login through UI
  await page.goto("https://rahulshettyacademy.com/client");
  await page.locator("#userEmail").fill(userData.email);
  await page.locator("#userPassword").fill(userData.password);
  await page.getByText("Login").click();
  await page.waitForLoadState("networkidle");

  // file for the state of the browser
  await browserContext.storageState({ path: "browserState.json" });

  // inject the context in the browser used for tests
  pageWithContext = await browser.newContext({ storageState: "browserState.json" });
});

test("Save session between tests", async () => {
  // create the page for the test with the context
  const page = await pageWithContext.newPage();

  await page.goto("https://rahulshettyacademy.com/client");

  const productTitle = await page.getByRole("heading", { level: 5 });

  await expect(productTitle.first()).toHaveText("ADIDAS ORIGINAL", { ignoreCase: true });
});

test("", async () => {
  const date = new Date();

  const todayDateFormatted = date
    .toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "2-digit",
    })
    .replace(",", "");
  const desiredProduct = "iphone 13 pro";
  const desiredProductPrice = "55000";


  const page = await pageWithContext.newPage();
  await page.goto("https://rahulshettyacademy.com/client");


  const cardBody = await page.locator(".card-body").filter({ hasText: desiredProduct });

  await cardBody.getByRole("button", { name: "Add To Cart" }).click();

  const alert = page.getByRole("alert");
  await expect(alert).toBeVisible();
  await expect(alert).toHaveText("Product Added To Cart");

  const price = await cardBody.locator(".text-muted").textContent();
  await expect(price?.split(" ").at(1)).toContain(desiredProductPrice);

  await page.locator('[routerlink="/dashboard/cart"]').click();

  await expect(page.locator(".cart").getByRole("heading", { level: 3 })).toHaveText(desiredProduct);

  // Fill credit car info
  await page.getByRole("button", { name: "Checkout" }).click();
  await page
    .locator("xpath=//*[@class='form__cc']//*[contains(text(),'Credit Card Number')]/../input")
    .fill("6666");
  await page.locator(".form__cc").getByRole("textbox").first().fill("9996 6666 9222 3333");
  await page.locator(".form__cc").getByRole("textbox").nth(1).fill("454");
  await page.locator(".form__cc").getByRole("textbox").nth(2).fill("John Doe");
  await page.locator(".form__cc [name='coupon']").fill("4");
  await page.getByRole("button", { name: "Apply Coupon" }).click();

  // apply cupon
  await page
    .locator("xpath=//*[@class='form__cc']//*[contains(text(),'Apply Coupon')]/../p")
    .waitFor({ state: "visible" });

  const text = await page
    .locator("xpath=//*[@class='form__cc']//*[contains(text(),'Apply Coupon')]/../p")
    .textContent();

  console.log(text);

  // shipping info
  expect(await page.locator(".details__user").getByRole("textbox").first().inputValue()).toEqual(
    userData.email,
  );

  await page
    .locator(".details__user")
    .getByPlaceholder("Select Country")
    .pressSequentially("Brazil");

  await page.getByText("Brazil").click();
  await page.getByText("Place Order").click();

  // order checking

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thankyou for the order.");

  const orderNumber = await page.locator("label.ng-star-inserted").textContent();
  const cleanOrderNumber = orderNumber?.replaceAll("|", "").trim();

  await page.getByRole("button", { name: "ORDERS" }).click();

  // Check data from order
  const table = await page.getByRole("table");
  const targetRow = table.locator("tr", { hasText: cleanOrderNumber });

  await expect(targetRow).toContainText(cleanOrderNumber!);
  await expect(targetRow).toContainText(desiredProduct);
  await expect(targetRow).toContainText(desiredProductPrice);
  await expect(targetRow).toContainText(todayDateFormatted);
});
