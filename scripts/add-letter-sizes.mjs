/**
 * Agrega los talles XXS, XS, S, M, L, XL, XXL, XXXL con stock 0 a todos los
 * productos ya cargados (stock principal + cada variante de color).
 * Solo completa los que faltan — nunca pisa un stock existente.
 * No toca pantalones (talles numéricos) ni productos de talle único.
 *
 * Uso:
 *   node --env-file=.env.local scripts/add-letter-sizes.mjs          → muestra qué cambiaría
 *   node --env-file=.env.local scripts/add-letter-sizes.mjs --apply  → guarda los cambios
 *
 * ⚠️ Duplica LETTER_SIZES / withLetterSizes de src/lib/sizes.ts (no puede importar TS).
 */

import pg from "pg";

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error("❌ Falta DATABASE_URL en el entorno (.env.local).");
  process.exit(1);
}

const APPLY = process.argv.includes("--apply");

const LETTER_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

function withLetterSizes(stock, category) {
  if (category === "pantalones") return stock;
  if (Object.keys(stock).every((s) => s === "ÚNICO")) return stock;
  const filled = {};
  for (const size of LETTER_SIZES) filled[size] = stock[size] ?? 0;
  for (const [size, qty] of Object.entries(stock)) filled[size] ??= qty;
  return filled;
}

const sameKeys = (a, b) => Object.keys(a).length === Object.keys(b).length;

const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 3 });

try {
  const { rows } = await pool.query(
    "SELECT id, name, category, stock, color_variants FROM products ORDER BY name"
  );

  let changed = 0;
  for (const p of rows) {
    const stock    = p.stock ?? {};
    const variants = Array.isArray(p.color_variants) ? p.color_variants : [];

    const newStock    = withLetterSizes(stock, p.category);
    const newVariants = variants.map((cv) => ({ ...cv, stock: withLetterSizes(cv.stock ?? {}, p.category) }));

    const touched =
      !sameKeys(stock, newStock) ||
      variants.some((cv, i) => !sameKeys(cv.stock ?? {}, newVariants[i].stock));

    if (!touched) continue;
    changed++;

    const added = LETTER_SIZES.filter((s) => !(s in stock) && s in newStock);
    console.log(`• [${p.category}] ${p.name} — agrega: ${added.join(", ") || "(solo en colores)"}`);

    if (APPLY) {
      await pool.query(
        "UPDATE products SET stock = $1, color_variants = $2, updated_at = now() WHERE id = $3",
        [JSON.stringify(newStock), JSON.stringify(newVariants), p.id]
      );
    }
  }

  console.log(
    `\n${changed} de ${rows.length} productos ${APPLY ? "actualizados ✅" : "se actualizarían (corré con --apply para guardar)"}`
  );
} finally {
  await pool.end();
}
