/**
 * Draws a transaction receipt as a PNG (PRD FR-23: "download or share available
 * receipts"). Canvas keeps the app font and the ₦ sign, needs no library and no print
 * dialog; the file can be shared like a bank-app receipt.
 */

export type ReceiptContent = {
  headline: string;
  amount: string;
  status: { label: string; text: string; background: string };
  rows: { label: string; value: string; strong?: boolean }[];
  reference: string;
  generatedAt: string;
};

const WIDTH = 480;
const PAD = 32;
const SCALE = 2;

/** Wraps `text` to `maxWidth`, at most `maxLines` lines (the last one ellipsised). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = `${kept[maxLines - 1]}…`;
    while (ctx.measureText(last).width > maxWidth && last.length > 2)
      last = `${last.slice(0, -2)}…`;
    kept[maxLines - 1] = last;
    return kept;
  }
  return lines;
}

export async function receiptPng(content: ReceiptContent): Promise<Blob> {
  const family = getComputedStyle(document.body).fontFamily || "Inter, system-ui, sans-serif";
  await document.fonts?.ready;

  // Measure first, so the canvas fits the rows.
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) throw new Error("Canvas is not available");
  probe.font = `600 14px ${family}`;
  const valueWidth = WIDTH - PAD * 2 - 150;
  const rowLines = content.rows.map((r) => wrap(probe, r.value, valueWidth).length);
  const rowsHeight = rowLines.reduce((sum, n) => sum + n * 21 + 18, 0);
  const height = 88 + 150 + 24 + rowsHeight + 24 + 70;

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = "top";

  // Page and header band.
  ctx.fillStyle = "#f6f8fc";
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, WIDTH, 72);
  ctx.fillStyle = "#33a7f5";
  ctx.font = `600 18px ${family}`;
  ctx.fillText("Paysplit", PAD, 26);
  ctx.fillStyle = "#101828";
  ctx.font = `500 14px ${family}`;
  ctx.textAlign = "right";
  ctx.fillText("Transaction Receipt", WIDTH - PAD, 29);
  ctx.textAlign = "left";

  // White card.
  const cardTop = 88;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(16, cardTop, WIDTH - 32, height - cardTop - 16);

  // Headline, amount, status.
  ctx.textAlign = "center";
  ctx.fillStyle = "#19213d";
  ctx.font = `400 14px ${family}`;
  ctx.fillText(content.headline, WIDTH / 2, cardTop + 28);
  ctx.fillStyle = "#000000";
  ctx.font = `700 40px ${family}`;
  ctx.fillText(content.amount, WIDTH / 2, cardTop + 48);
  ctx.font = `500 12px ${family}`;
  const pillWidth = ctx.measureText(content.status.label).width + 16;
  ctx.fillStyle = content.status.background;
  ctx.beginPath();
  ctx.roundRect(WIDTH / 2 - pillWidth / 2, cardTop + 106, pillWidth, 24, 12);
  ctx.fill();
  ctx.fillStyle = content.status.text;
  ctx.fillText(content.status.label, WIDTH / 2, cardTop + 112);
  ctx.textAlign = "left";

  // Divider and rows.
  let y = cardTop + 150;
  ctx.fillStyle = "#e4e4e4";
  ctx.fillRect(16, y, WIDTH - 32, 1);
  y += 24;
  for (const row of content.rows) {
    ctx.font = `400 14px ${family}`;
    ctx.fillStyle = "#727272";
    ctx.fillText(row.label, PAD + 8, y);
    ctx.font = `${row.strong ? 600 : 400} 14px ${family}`;
    ctx.fillStyle = "#121212";
    ctx.textAlign = "right";
    const lines = wrap(ctx, row.value, valueWidth);
    lines.forEach((line, i) => ctx.fillText(line, WIDTH - PAD - 8, y + i * 21));
    ctx.textAlign = "left";
    y += lines.length * 21 + 18;
  }

  // Footer.
  y += 6;
  ctx.fillStyle = "#e4e4e4";
  ctx.fillRect(16, y, WIDTH - 32, 1);
  ctx.fillStyle = "#727272";
  ctx.font = `400 12px ${family}`;
  ctx.textAlign = "center";
  ctx.fillText(`Generated ${content.generatedAt}`, WIDTH / 2, y + 18);
  ctx.fillText(`Reference ${content.reference}`, WIDTH / 2, y + 36);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not draw the receipt"))),
      "image/png",
    ),
  );
}
