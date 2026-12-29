export function controller() {
  const cursor = document.createElement("div");
  cursor.className = "cursor";
  cursor.hidden = true;
  document.body.appendChild(cursor);
  let x = innerWidth / 2,
    y = innerHeight / 2,
    frame = 0,
    held = false,
    previous: boolean[] = [];
  const hide = () => (cursor.hidden = true);
  window.addEventListener("pointermove", hide);
  function scan() {
    frame = requestAnimationFrame(scan);
    const pad = navigator.getGamepads?.().find(Boolean);
    if (!pad) return;
    const down = pad.buttons.map((b) => b.pressed);
    const axis = (i: number) =>
      Math.abs(pad.axes[i]) > 0.15 ? pad.axes[i] : 0;
    if (down.some(Boolean) || axis(0) || axis(1)) cursor.hidden = false;
    x = Math.max(0, Math.min(innerWidth - 1, x + axis(0) * 8));
    y = Math.max(0, Math.min(innerHeight - 1, y + axis(1) * 8));
    cursor.style.transform = "translate(" + x + "px," + y + "px)";
    const el = document.elementFromPoint(x, y);
    const canvas = document.querySelector("canvas")!;
    const pointer = (type: string) =>
      canvas.dispatchEvent(
        new PointerEvent(type, {
          clientX: x,
          clientY: y,
          pointerId: 999,
          button: down[2] ? 2 : 0,
          buttons: 1,
        }),
      );
    if ((down[0] || down[2]) && !previous[0] && !previous[2]) {
      if (el === canvas) {
        held = true;
        pointer("pointerdown");
      } else el?.closest("button")?.click();
    }
    if (held) {
      held = down[0] || down[2];
      pointer(held ? "pointermove" : "pointerup");
    }
    if (down[1] && !previous[1])
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    if (down[9] && !previous[9])
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
    if (down[4] || down[5])
      canvas.dispatchEvent(
        new WheelEvent("wheel", { deltaY: down[4] ? 18 : -18 }),
      );
    if (axis(2) || axis(3))
      canvas.dispatchEvent(
        new CustomEvent("pan", { detail: [axis(2), axis(3)] }),
      );
    if (axis(1) && el?.closest("section"))
      el.closest("section")!.scrollTop += axis(1) * 5;
    previous = down;
  }
  scan();
  return () => {
    cancelAnimationFrame(frame);
    cursor.remove();
    window.removeEventListener("pointermove", hide);
  };
}
