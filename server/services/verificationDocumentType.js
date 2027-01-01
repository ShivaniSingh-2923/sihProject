const PDF_HEADER = /%PDF-\d\.\d/;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const isPdf = (buffer) => {
  const header = buffer.subarray(0, Math.min(buffer.length, 1024)).toString('latin1');
  const trailer = buffer.subarray(Math.max(0, buffer.length - 1024)).toString('latin1');
  const contents = buffer.toString('latin1');
  return PDF_HEADER.test(header) &&
    /\b\d+\s+\d+\s+obj\b/.test(contents) &&
    /startxref\s+\d+/.test(trailer) &&
    trailer.includes('%%EOF');
};

const isStartOfFrame = (marker) => (
  marker >= 0xc0 &&
  marker <= 0xcf &&
  ![0xc4, 0xc8, 0xcc].includes(marker)
);

const isJpeg = (buffer) => {
  if (buffer.length < 12 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return false;
  let offset = 2;
  let hasFrame = false;

  while (offset < buffer.length - 2) {
    if (buffer[offset] !== 0xff) return false;
    while (buffer[offset] === 0xff) offset += 1;
    const marker = buffer[offset];
    offset += 1;
    if (marker === 0xd8 || marker === 0x01 || marker >= 0xd0 && marker <= 0xd7) continue;
    if (offset + 2 > buffer.length) return false;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return false;
    if (isStartOfFrame(marker) && segmentLength >= 8) hasFrame = true;
    if (marker === 0xda) {
      return hasFrame &&
        segmentLength >= 6 &&
        offset + segmentLength < buffer.length - 2 &&
        buffer[buffer.length - 2] === 0xff &&
        buffer[buffer.length - 1] === 0xd9;
    }
    offset += segmentLength;
  }
  return false;
};

const isPng = (buffer) => {
  if (buffer.length < 45 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return false;
  let offset = 8;
  let hasHeader = false;
  let hasImageData = false;

  while (offset + 12 <= buffer.length) {
    const chunkLength = buffer.readUInt32BE(offset);
    const chunkType = buffer.toString('ascii', offset + 4, offset + 8);
    const nextOffset = offset + chunkLength + 12;
    if (nextOffset > buffer.length) return false;
    if (!hasHeader) {
      if (chunkType !== 'IHDR' || chunkLength !== 13) return false;
      const width = buffer.readUInt32BE(offset + 8);
      const height = buffer.readUInt32BE(offset + 12);
      if (width < 1 || height < 1) return false;
      hasHeader = true;
    } else if (chunkType === 'IHDR') {
      return false;
    }
    if (chunkType === 'IDAT') hasImageData = true;
    if (chunkType === 'IEND') return chunkLength === 0 && hasImageData && nextOffset === buffer.length;
    offset = nextOffset;
  }
  return false;
};

export const detectVerificationDocumentType = (buffer) => {
  if (!Buffer.isBuffer(buffer)) return null;
  if (isPdf(buffer)) return { mimeType: 'application/pdf', extension: 'pdf' };
  if (isJpeg(buffer)) return { mimeType: 'image/jpeg', extension: 'jpg' };
  if (isPng(buffer)) return { mimeType: 'image/png', extension: 'png' };
  return null;
};
