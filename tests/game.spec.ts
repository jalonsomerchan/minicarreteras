import { test, expect } from "@playwright/test";
test("construcción táctil, velocidad, pausa y reanudación", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Jugar").click();
  await page.keyboard.press("Space");
  const cdp = await page.context().newCDPSession(page);
  for (let i = 0; i < 8; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: i ? "touchMove" : "touchStart",
      touchPoints: [{ x: 438 + i * 46, y: 391 - i * 6.6 }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.getByTitle("Carretera", { exact: true })).toHaveText("26");
  await page.keyboard.press("f");
  await expect(page.locator(".pill").first()).toHaveText("1");
  await page.getByTitle("Menú").click();
  await page.getByText("Guardar y salir").click();
  await expect(page.getByText("Jugar")).toBeVisible();
  await page.reload();
  await page.getByTitle("Partidas").click();
  await page.locator("section nav button").first().click();
  await expect(page.getByTitle("Carretera", { exact: true })).toHaveText("26");
});
test("móvil y creativo", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByText("Clásico").click();
  await page.getByText("Creativo").click();
  await page.getByText("Jugar").click();
  await expect(page.getByTitle("Carretera", { exact: true })).toHaveText("∞");
  await expect(page.locator("footer")).toBeInViewport();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 375);
});
test("derrota y continuación", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText("Jugar").click();
  await page.keyboard.press("f");
  await page.clock.runFor(21000);
  await expect(page.getByText("Ciudad saturada")).toBeVisible();
  await page.getByText("Seguir en Infinito").click();
  await expect(page.getByText("Ciudad saturada")).toBeHidden();
});
test("dos dedos amplían sin construir y el trazado vertical coincide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByText("Jugar").click();
  await page.keyboard.press("Space");
  const cdp = await page.context().newCDPSession(page);
  const send = (
    type: string,
    touchPoints: { x: number; y: number; id: number }[],
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: type as "touchStart" | "touchEnd" | "touchMove",
      touchPoints,
    });
  await send("touchStart", [
    { x: 145, y: 400, id: 1 },
    { x: 245, y: 400, id: 2 },
  ]);
  for (const d of [51, 60])
    await send("touchMove", [
      { x: 195 - d, y: 400, id: 1 },
      { x: 195 + d, y: 400, id: 2 },
    ]);
  await send("touchEnd", []);
  await page.waitForTimeout(100);
  await expect(page.getByTitle("Carretera", { exact: true })).toHaveText("32");
  await send("touchStart", [{ x: 177, y: 289, id: 1 }]);
  await send("touchMove", [{ x: 213, y: 537, id: 1 }]);
  await send("touchEnd", []);
  await expect(page.getByTitle("Carretera", { exact: true })).toHaveText("26");
});

test("cámara con flechas, WASD, mano y centrado sin gastar piezas", async ({page})=>{
  await page.goto("/");
  await page.getByText("Jugar").click();
  await page.keyboard.press("Space");
  const frame=()=>page.locator("canvas").evaluate((el:HTMLCanvasElement)=>el.toDataURL());
  await page.waitForTimeout(150);
  const original=await frame();
  await page.keyboard.press("ArrowRight");
  await expect.poll(async()=>await frame()===original).toBe(false);
  await page.keyboard.press("a");
  await expect.poll(async()=>await frame()===original).toBe(true);
  await page.getByTitle("Mover mapa").click();
  await page.mouse.move(438,391);
  await page.mouse.down();
  await page.mouse.move(760,345);
  await page.mouse.up();
  await expect.poll(async()=>await frame()===original).toBe(false);
  await page.getByTitle("Centrar mapa").click();
  await expect.poll(async()=>await frame()===original).toBe(true);
  await expect(page.getByTitle("Carretera",{exact:true})).toHaveText("32");
});

test("Los Ángeles: dos rutas válidas permiten llegar a semana 2 desde la interfaz", async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.goto("/");
  await page.getByText("Jugar").click();
  await page.keyboard.press("Space");
  // Red uses the original tutorial route; blue is now a shorter independent
  // route in the northern part of the map (6 road-length units).
  for (const [x1, y1, x2, y2] of [[438,391,760,345],[760,207,484,207]]) {
    await page.mouse.move(x1,y1);
    await page.mouse.down();
    await page.mouse.move(x2,y2,{steps:8});
    await page.mouse.up();
  }
  await expect(page.getByTitle("Carretera",{exact:true})).toHaveText("21");
  await page.keyboard.press("f");
  await page.clock.runFor(24_500);
  await expect(page.getByText("Semana 2",{exact:true})).toBeVisible();
  await page.getByText("+26 carreteras",{exact:true}).click();
  await page.clock.runFor(4_000);
  await expect(page.getByText("Ciudad saturada")).toBeHidden();
  await expect(page.locator(".pill").first()).not.toHaveText("0");
});
