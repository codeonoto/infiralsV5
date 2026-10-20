export function imageCrop(width: number, height: number, ratio: number, zoom: number, x: number, y: number) {
  const baseWidth = Math.min(width, height * ratio);
  const cropWidth = baseWidth / Math.max(1, zoom);
  const cropHeight = cropWidth / ratio;
  return { x: (width - cropWidth) * Math.min(1, Math.max(0, x)), y: (height - cropHeight) * Math.min(1, Math.max(0, y)), width: cropWidth, height: cropHeight };
}
