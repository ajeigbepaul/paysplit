import { KYC_IMAGE_TYPES, KYC_MAX_FILE_BYTES } from "@/features/kyc/schemas";

/**
 * Browser-side image prep for KYC uploads (API-FINDINGS A9: PNG/JPG, ≤ 2 MB).
 * Small PNG/JPEGs pass through unchanged; anything larger is redrawn as a JPEG,
 * stepping quality and then size down until it fits.
 */
export async function prepareKycImage(
  source: Blob,
  name = "image.jpg",
  maxBytes = KYC_MAX_FILE_BYTES,
): Promise<File> {
  const allowed = (KYC_IMAGE_TYPES as readonly string[]).includes(source.type);
  if (allowed && source.size <= maxBytes) {
    return source instanceof File ? source : new File([source], name, { type: source.type });
  }
  if (!source.type.startsWith("image/")) {
    throw new Error("Choose a PNG or JPG image.");
  }

  const bitmap = await createImageBitmap(source);
  try {
    let scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.85, 0.75, 0.65]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality),
        );
        if (blob && blob.size <= maxBytes) {
          return new File([blob], name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
        }
      }
      scale *= 0.8;
    }
  } finally {
    bitmap.close();
  }
  throw new Error("That image is too large. Try a smaller photo.");
}
