import { test, expect, request } from "@playwright/test";

const userData = {
  firstName: "John",
  lastName: "doe",
  phone: "1234567890",
  email: "john.doe12@example.com",
  password: "Password@123!",
};

async function loginWithApi(user: string, pass: string) {
  const apiUrl = "https://rahulshettyacademy.com/api/ecom/auth/login";
  const loginPayload = {
    userEmail: user,
    userPassword: pass,
  };

  const apiContext = await request.newContext();
  const response = await apiContext.post(apiUrl, { data: loginPayload });

  expect(response.ok()).toBeTruthy();
  expect(response.status()).toBe(200);

  const loginResponseJson = await response.json();
  token = loginResponseJson.token;

  return token;
}

async function createOrderApi(productId = "6960eae1c941646b7a8b3ed3") {
  const orderPayload = {
    orders: [
      {
        country: "India",
        productOrderedId: productId,
      },
    ],
  };

  const orderApiiUrl = "https://rahulshettyacademy.com/api/ecom/order/create-order";

  const apiContext = await request.newContext();
  const res = await apiContext.post(orderApiiUrl, {
    headers: { authorization: token},
    data: orderPayload,
  });

  expect(res.status()).toBe(201);

  const orderResponse = await res.json();
  expect(orderResponse.message).toBe("Order Placed Successfully");

  return orderResponse.orders[0];
}

let token: string;

test.beforeAll(async () => {
  token = await loginWithApi(userData.email, userData.password);
});

test("Skip login with api call", async ({ page }) => {
  await page.addInitScript((value) => {
    window.localStorage.setItem("token", value);
  }, token);

  // await page.locator("#userEmail").fill(userData.email);
  // await page.locator("#userPassword").fill(userData.password);
  // await page.getByText("Login").click();

  await page.goto("https://rahulshettyacademy.com/client");
  const productTitle = page.getByRole("heading", { level: 5 });
  await expect(productTitle.first()).toHaveText("ADIDAS ORIGINAL", { ignoreCase: true });
});

test("Verify if order created is showing in history page", async ({ page }) => {
  await page.addInitScript((value) => {
    window.localStorage.setItem("token", value);
  }, token);

  const orderId = await createOrderApi();

  await page.goto("https://rahulshettyacademy.com/client");
  const productTitle = page.getByRole("heading", { level: 5 });
  await expect(productTitle.first()).toHaveText("ADIDAS ORIGINAL", { ignoreCase: true });

  await page.locator('button[routerlink="/dashboard/myorders"]').click();

  const orders = page.locator("tbody th");

  await expect(orders).toContainText([orderId], { ignoreCase: true });
});


test("Save session between tests", async ({ page }) => {
  
});