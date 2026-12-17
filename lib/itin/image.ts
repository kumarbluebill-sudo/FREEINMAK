/** Reads an image file and shrinks it so it fits in browser storage and exports. */
export function shrinkImage(file: File, maxSide = 1400, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please pick an image file (JPG, PNG or WebP)."));
    const r = new FileReader();
    r.onerror = () => reject(new Error("That file could not be read."));
    r.onload = () => {
      const src = String(r.result);
      if (file.type === "image/svg+xml") return resolve(src);
      const img = new Image();
      img.onerror = () => reject(new Error("That image could not be opened."));
      img.onload = () => {
        const k = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * k));
        const h = Math.max(1, Math.round(img.height * k));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) return resolve(src);
        // Logos keep transparency; photos become JPEG.
        const keepAlpha = file.type === "image/png" && maxSide <= 600;
        if (!keepAlpha) {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(keepAlpha ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", quality));
      };
      img.src = src;
    };
    r.readAsDataURL(file);
  });
}
