/**
 * Chunks text into segments of appropriate length with overlapping regions
 * to ensure that context around split boundaries is not lost.
 */
export function chunkText(text: string, chunkSize = 1000, overlap = 200): string[] {
  const chunks: string[] = [];
  if (!text) return chunks;

  let index = 0;
  while (index < text.length) {
    if (index + chunkSize >= text.length) {
      chunks.push(text.slice(index).trim());
      break;
    }

    // Attempt to split at a word boundary (space) near the desired chunkSize
    let splitPoint = index + chunkSize;
    const lookback = Math.min(100, chunkSize);
    const searchArea = text.slice(splitPoint - lookback, splitPoint);
    const lastSpace = searchArea.lastIndexOf(' ');

    if (lastSpace !== -1) {
      splitPoint = (splitPoint - lookback) + lastSpace;
    }

    chunks.push(text.slice(index, splitPoint).trim());
    index = splitPoint - overlap;
  }

  return chunks.filter(chunk => chunk.length > 5);
}
