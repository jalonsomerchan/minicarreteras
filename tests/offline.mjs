import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4317, strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4317/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText("Jugar").click({ timeout: 5000 });
  await page.getByTitle("Menú").click();
  await page.getByText("Guardar y salir").click();
  await page.getByText("Jugar").waitFor();
  await page.getByText("Clásico").click();
  await page.getByText("Creativo").click();
  for (let n = 0; n < 28; n++) {
    await page.getByText("Jugar").click();
    await page.waitForTimeout(70);
    await page.getByTitle("Menú").click();
    await page.getByText("Guardar y salir").click();
    await page.getByTitle("Siguiente").click();
  }
  assert.deepEqual(errors, []);
  console.log("28 ciudades disponibles sin conexión");
} finally {
  await browser.close();
  server.httpServer.close();
}
