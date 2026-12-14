import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const [file, slug] = process.argv.slice(2);
if (!file || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  console.error("Gebruik npm run artwork -- foto.jpg titel-van-het-werk");
  process.exit(1);
}

const source = sharp(file).autoOrient();
for (const [suffix, edge, quality] of [["", 2400, 91], ["-preview", 760, 85]]) {
  const name = join("public", "images", slug + suffix + ".webp");
  const { data, info } = await source.clone()
    .resize(edge, edge, { fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toBuffer({ resolveWithObject: true });
  await writeFile(name, data, { flag: "wx" });
  console.log(name, info.width + " × " + info.height);
}
