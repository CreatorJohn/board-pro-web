export interface ImageBlob {
  dataUrl: string;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export function splitImageIntoBlobs(canvas: HTMLCanvasElement): ImageBlob[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const visited = new Uint8Array(width * height);
  const blobs: ImageBlob[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const alpha = data[idx * 4 + 3];

      if (alpha > 0 && !visited[idx]) {
        // Start BFS to find blob
        const blobPixels: { x: number, y: number }[] = [];
        const queue: [number, number][] = [[x, y]];
        visited[idx] = 1;

        let minX = x, maxX = x, minY = y, maxY = y;

        let head = 0;
        while (head < queue.length) {
          const [currX, currY] = queue[head++];
          blobPixels.push({ x: currX, y: currY });

          minX = Math.min(minX, currX);
          maxX = Math.max(maxX, currX);
          minY = Math.min(minY, currY);
          maxY = Math.max(maxY, currY);

          // Neighbors
          for (let dy = -1; head < 1000000 && dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = currX + dx;
              const ny = currY + dy;

              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const nIdx = ny * width + nx;
                if (data[nIdx * 4 + 3] > 0 && !visited[nIdx]) {
                  visited[nIdx] = 1;
                  queue.push([nx, ny]);
                }
              }
            }
          }
        }

        // Create new canvas for blob
        const bW = maxX - minX + 1;
        const bH = maxY - minY + 1;
        const bCanvas = document.createElement('canvas');
        bCanvas.width = bW;
        bCanvas.height = bH;
        const bCtx = bCanvas.getContext('2d')!;
        const bImageData = bCtx.createImageData(bW, bH);

        for (const p of blobPixels) {
          const srcIdx = (p.y * width + p.x) * 4;
          const dstIdx = ((p.y - minY) * bW + (p.x - minX)) * 4;
          bImageData.data[dstIdx] = data[srcIdx];
          bImageData.data[dstIdx + 1] = data[srcIdx + 1];
          bImageData.data[dstIdx + 2] = data[srcIdx + 2];
          bImageData.data[dstIdx + 3] = data[srcIdx + 3];
        }
        bCtx.putImageData(bImageData, 0, 0);

        blobs.push({
          dataUrl: bCanvas.toDataURL(),
          offsetX: minX,
          offsetY: minY,
          width: bW,
          height: bH
        });
      }
    }
  }

  return blobs;
}
