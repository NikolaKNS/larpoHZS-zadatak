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
  const width = 960;
  const height = 240;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const drawnWidth = bitmap.width * scale;
  const drawnHeight = bitmap.height * scale;
  context.drawImage(bitmap, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  if (bitmap.close) bitmap.close();
  let quality = 0.68;
  let url = canvas.toDataURL('image/jpeg', quality);
  while (url.length > MAX && quality > 0.36) {
    quality -= 0.08;
    url = canvas.toDataURL('image/jpeg', quality);
  }
  if (url.length > MAX) throw new Error('Naslovna slika je prevelika. Probaj manju.');
  return url;
}
