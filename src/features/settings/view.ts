/** 1 → "1st", 2 → "2nd", 11 → "11th", 22 → "22nd" (Figma "Expected Payday": "28th"). */
export function ordinal(day: number): string {
  const tens = day % 100;
  if (tens >= 11 && tens <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

/** Longest side of an uploaded profile photo, in pixels. */
export const PROFILE_PHOTO_SIZE = 512;

/**
 * Shrinks a photo to at most 512 px on its longest side and re-encodes it as JPEG, so it
 * stays well under the 4 MB upload cap (A27). Browser only. Throws if it can't decode.
 */
export async function compressImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PROFILE_PHOTO_SIZE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw new Error("Couldn't encode the photo");
  const name = file.name.replace(/\.[^.]+$/, "") || "profile";
  return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
}
