export interface CompressedImageResult {
  base64: string;
  mimeType: string;
  previewUrl: string;
}

export async function compressImageFileToBase64(
  file: File,
  maxDimension = 1600,
  quality = 0.85
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('請選擇圖片格式的檔案（JPG、PNG、WebP 或手機拍照）。');
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('無法讀取這張圖片，請嘗試其他照片。'));
      el.src = previewUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('瀏覽器畫布初始化失敗，無法處理圖片。');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

    return {
      base64,
      mimeType: 'image/jpeg',
      previewUrl,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}
