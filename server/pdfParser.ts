import { extractText } from 'unpdf';

export interface PDFData {
  text: string;
  numpages: number;
  info: any;
}

/**
 * Parses a PDF buffer and extracts text using unpdf.
 */
export async function parsePDF(buffer: Buffer): Promise<string> {
  try {
    // Convert Buffer to strict Uint8Array
    const uint8Array = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const { text } = await extractText(uint8Array);
    if (Array.isArray(text)) {
      return text.join('\n');
    }
    return text || '';
  } catch (error) {
    console.error('Error in PDF extraction:', error);
    throw new Error('Failed to parse PDF document. Ensure the file is not corrupted or password protected.');
  }
}

