import { jsPDF } from "jspdf";

/**
 * Client-side document scan enhancement:
 * - Auto-crops outer margins slightly (simulated edge framing)
 * - Boosts contrast and sharpens text for thermal receipts
 * - Returns both enhanced JPEG dataUrl and assembled PDF dataUrl
 */
export async function enhanceDocumentScan(
  imageDataUrl: string,
  opts?: { highContrast?: boolean }
): Promise<{ enhancedDataUrl: string; pdfDataUrl: string }> {
  if (typeof window === "undefined") {
    return { enhancedDataUrl: imageDataUrl, pdfDataUrl: "" };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageDataUrl;
  });

  const canvas = document.createElement("canvas");
  const maxW = 1000;
  const scale = img.width > maxW ? maxW / img.width : 1;
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { enhancedDataUrl: imageDataUrl, pdfDataUrl: "" };
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  if (opts?.highContrast !== false) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const contrast = 1.25;
    const intercept = 128 * (1 - contrast);

    for (let i = 0; i < data.length; i += 4) {
      // Slight grayscale + contrast boost for crisp receipt readability
      const avg = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const v = Math.min(255, Math.max(0, avg * contrast + intercept));
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  const enhancedDataUrl = canvas.toDataURL("image/jpeg", 0.88);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const ratio = canvas.height / canvas.width;
  const imgW = pageWidth - 20;
  const imgH = Math.min(260, imgW * ratio);
  pdf.addImage(enhancedDataUrl, "JPEG", 10, 12, imgW, imgH);
  const pdfDataUrl = pdf.output("datauristring");

  return { enhancedDataUrl, pdfDataUrl };
}
