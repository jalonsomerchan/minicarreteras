export async function clip(canvas: HTMLCanvasElement) {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const encoder = GIFEncoder(),
    buffer = document.createElement("canvas"),
    s = Math.min(1, 600 / Math.max(canvas.width, canvas.height));
  const w = (buffer.width = Math.round(canvas.width * s)),
    h = (buffer.height = Math.round(canvas.height * s));
  const ctx = buffer.getContext("2d", { willReadFrequently: true })!;
  for (let i = 0; i < 30; i++) {
    ctx.drawImage(canvas, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data,
      palette = quantize(rgba, 128);
    encoder.writeFrame(applyPalette(rgba, palette), w, h, {
      palette,
      delay: 100,
    });
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  encoder.finish();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([encoder.bytes()], { type: "image/gif" }),
  );
  a.download = "minicarreteras.gif";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
