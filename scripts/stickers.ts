import sharp from 'sharp';

interface Bitmap {
  data: Buffer;
  width: number;
  height: number;
}

interface Shape {
  id: number;
  size: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const STICKER_SIZE = 240;

const isMagenta = (red: number, green: number, blue: number) => Math.min(red, blue) - green > 60;

async function readWithoutBackground(file: string): Promise<Bitmap> {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let offset = 0; offset < data.length; offset += 4) {
    if (isMagenta(data.readUInt8(offset), data.readUInt8(offset + 1), data.readUInt8(offset + 2))) data.writeUInt8(0, offset + 3);
  }
  return { data, width: info.width, height: info.height };
}

/** Collects all visible pixels connected to `start` and marks them in `labels`. */
function traceShape({ data, width, height }: Bitmap, labels: Int32Array, start: number, id: number): Shape {
  const shape: Shape = { id, size: 0, left: width, top: height, right: 0, bottom: 0 };
  const stack = [start];
  const visit = (pixel: number) => {
    if (labels[pixel] !== -1 || data[pixel * 4 + 3] === 0) return;
    labels[pixel] = id;
    stack.push(pixel);
  };
  labels[start] = id;
  for (let pixel = stack.pop(); pixel !== undefined; pixel = stack.pop()) {
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    shape.size += 1;
    shape.left = Math.min(shape.left, x);
    shape.right = Math.max(shape.right, x);
    shape.top = Math.min(shape.top, y);
    shape.bottom = Math.max(shape.bottom, y);
    if (x > 0) visit(pixel - 1);
    if (x < width - 1) visit(pixel + 1);
    if (y > 0) visit(pixel - width);
    if (y < height - 1) visit(pixel + width);
  }
  return shape;
}

function findShapes(bitmap: Bitmap) {
  const labels = new Int32Array(bitmap.width * bitmap.height).fill(-1);
  const shapes: Shape[] = [];
  for (let pixel = 0; pixel < labels.length; pixel += 1) {
    if (labels[pixel] === -1 && bitmap.data[pixel * 4 + 3] !== 0) shapes.push(traceShape(bitmap, labels, pixel, shapes.length));
  }
  const speck = labels.length / 2000;
  return { labels, shapes: shapes.filter((shape) => shape.size > speck) };
}

/** Cuts a sheet of stickers on magenta into one transparent file per name. */
export async function cutSheet(file: string, names: string[], columns: number, directory: string): Promise<void> {
  const bitmap = await readWithoutBackground(file);
  const { data, width, height } = bitmap;
  const { labels, shapes } = findShapes(bitmap);

  const cellOf = ({ left, right, top, bottom }: Shape) =>
    Math.floor((((top + bottom) / 2) * columns) / height) * columns + Math.floor((((left + right) / 2) * columns) / width);

  await Promise.all(
    names.map(async (name, index) => {
      const own = shapes.filter((shape) => cellOf(shape) === index);
      if (own.length === 0) throw new Error(`no sticker found for ${name}`);
      const ids = new Set(own.map((shape) => shape.id));
      const pixels = Buffer.from(data);
      for (const [pixel, label] of labels.entries()) {
        if (!ids.has(label)) pixels[pixel * 4 + 3] = 0;
      }
      const left = Math.min(...own.map((shape) => shape.left));
      const top = Math.min(...own.map((shape) => shape.top));
      const right = Math.max(...own.map((shape) => shape.right));
      const bottom = Math.max(...own.map((shape) => shape.bottom));
      await sharp(pixels, { raw: { width, height, channels: 4 } })
        .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
        .resize(STICKER_SIZE, STICKER_SIZE, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
        .webp({ quality: 85 })
        .toFile(`${directory}/${name}.webp`);
      console.log(`✓ ${directory}/${name}.webp`);
    }),
  );
}
