const MAX = 24000;

export async function compressPhoto(file) {
  if (!file || !String(file.type || '').startsWith('image/')) throw new Error('Izaberi sliku.');
  const bitmap = await createImageBitmap(file);
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const scale = Math.max(size / bitmap.width, size / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
  if (bitmap.close) bitmap.close();
  let quality = 0.72;
  let url = canvas.toDataURL('image/jpeg', quality);
  while (url.length > MAX && quality > 0.42) {
    quality -= 0.08;
    url = canvas.toDataURL('image/jpeg', quality);
  }
  if (url.length > MAX) throw new Error('Slika je prevelika. Probaj manju.');
  return url;
}

export async function compressBanner(file) {
  if (!file || !String(file.type || '').startsWith('image/')) throw new Error('Izaberi sliku.');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  try {
    // A detailed photo may exceed the server limit even at low JPEG quality.
    for (const width of [960, 720, 480, 320]) {
      const height = width / 4;
      canvas.width = width;
      canvas.height = height;
      const scale = Math.max(width / bitmap.width, height / bitmap.height);
      const w = bitmap.width * scale;
      const h = bitmap.height * scale;
      context.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
      for (const quality of [0.68, 0.6, 0.52, 0.44, 0.36]) {
        const url = canvas.toDataURL('image/jpeg', quality);
        if (url.length <= MAX) return url;
      }
    }
    throw new Error('Naslovna slika je prevelika. Probaj manju.');
  } finally {
    bitmap.close?.();
  }
}
