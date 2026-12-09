/**
 * Generates the Playwright fixture: a flat 900x1200 PNG that stands in for a slip.
 * The OCR provider is mocked in e2e, so only the image pipeline needs real pixels.
 */
import fs from "node:fs";
import zlib from "node:zlib";

const width = 900;
const height = 1200;

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([length, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(width, 0);
ihdr.writeUInt32BE(height, 4);
ihdr[8] = 8;
ihdr[9] = 2;

const row = Buffer.alloc(1 + width * 3);
row.fill(245, 1);
const raw = Buffer.concat(Array.from({ length: height }, () => row));

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw)),
  chunk("IEND", Buffer.alloc(0)),
]);

fs.mkdirSync("e2e/fixtures", { recursive: true });
fs.writeFileSync("e2e/fixtures/slip.png", png);
console.log("wrote e2e/fixtures/slip.png");
