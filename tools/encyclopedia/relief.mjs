// One language-independent land texture per region. The SVG supplies the
// coastline, boundaries and lettering, so all must share its exact projection.
import path from 'node:path';
import { geoOrthographic } from 'd3-geo';
import sharp from 'sharp';
import { ROOT } from './lib.mjs';
import { W, H } from './map.mjs';

let source;

export async function writeRegionRelief(outFile, { centre: [lng, lat], scale }) {
  source ??= sharp(path.join(ROOT, 'assets/relief-8k.webp')).raw().toBuffer({ resolveWithObject: true });
  const { data, info: { width, height } } = await source;
  const projection = geoOrthographic().rotate([-lng, -lat]).scale(scale).translate([W / 2, H / 2]);
  // Extend the lowland colour past the limb to avoid a dark fringe at the clip.
  const pixels = Buffer.alloc(W * H * 3, Buffer.from([156, 196, 149]));

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      if ((x + 0.5 - W / 2) ** 2 + (y + 0.5 - H / 2) ** 2 > scale ** 2) continue;
      const [lon, lat] = projection.invert([x + 0.5, y + 0.5]);
      const u = (lon + 180) * width / 360 - 0.5;
      const v = Math.max(0, Math.min(height - 1, (90 - lat) * height / 180 - 0.5));
      const x0 = Math.floor(u), y0 = Math.floor(v);
      let r = 0, g = 0, b = 0;
      // Bilinear sampling with wrap at the antimeridian. Replace ocean samples
      // with lowland colour where the raster and simplified shoreline disagree.
      for (let dy = 0; dy <= 1; dy++) {
        for (let dx = 0; dx <= 1; dx++) {
          const j = (Math.min(height - 1, y0 + dy) * width + (x0 + dx + width) % width) * 3;
          const w = (dx ? u - x0 : 1 - u + x0) * (dy ? v - y0 : 1 - v + y0);
          const water = data[j + 2] > data[j + 1] + 3 && data[j + 1] > data[j] + 3;
          r += w * (water ? 134 : data[j]);
          g += w * (water ? 170 : data[j + 1]);
          b += w * (water ? 161 : data[j + 2]);
        }
      }
      // Warm the cool lowlands towards leaf green and lift the shaded slopes.
      pixels[i] = Math.min(255, r + 22);
      pixels[i + 1] = Math.min(255, g + 26);
      pixels[i + 2] = Math.max(0, Math.min(255, b + 8 - Math.max(0, g - r) * 0.55));
    }
  }
  await sharp(pixels, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 81 }).toFile(outFile);
}
