import { expect, test } from "@playwright/test";

test("reads a slip, shows a verdict, and flags the same image twice", async ({
  page,
}) => {
  test.setTimeout(90_000);

  await test.step("open the page", async () => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Payment OCR" }),
    ).toBeVisible();
  });

  const input = page.locator('input[type="file"]');

  await test.step("upload a slip and wait for OCR", async () => {
    await input.setInputFiles("e2e/fixtures/slip.png");
    await expect(page.getByText("ผลตรวจสลิป")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("คะแนนความน่าเชื่อถือ")).toBeVisible();
    await expect(page.getByText("ปกติ", { exact: true })).toBeVisible();
    await expect(page.getByLabel("จำนวนเงิน (บาท)")).toHaveValue("1250.5");
    await expect(page.getByText("ไม่ใช่การยืนยันจากธนาคาร")).toBeVisible();
  });

  await test.step("editing a field recomputes the verdict", async () => {
    await page.getByLabel("จำนวนเงิน (บาท)").fill("0");
    await page.getByLabel("เลขที่อ้างอิง").fill("");
    await expect(page.getByText("น่าสงสัย", { exact: true })).toBeVisible();
  });

  await test.step("upload the same image again", async () => {
    await page.getByRole("button", { name: "เปลี่ยนรูป" }).click();
    await input.setInputFiles("e2e/fixtures/slip.png");
    await expect(page.getByText("เคยเห็นรูปนี้ในเบราว์เซอร์นี้")).toBeVisible({
      timeout: 30_000,
    });
  });
});
