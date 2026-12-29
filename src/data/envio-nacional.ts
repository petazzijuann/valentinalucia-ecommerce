/**
 * Tarifas de envío nacional desde Rosario, por código postal.
 * El precio es POR PEDIDO: es el mismo lleve una prenda o varias.
 */
export interface TarifaZona {
  nombre:    string;
  sucursal:  number;
  domicilio: number;
}

/** Rangos de código postal, inclusivos y sin huecos entre sí (1000 a 9499). */
const ZONAS: Array<{ desde: number; hasta: number; tarifa: TarifaZona }> = [
  { desde: 1000, hasta: 1999, tarifa: { nombre: "CABA y Gran Buenos Aires",    sucursal:  9200, domicilio: 12700 } },
  { desde: 2000, hasta: 3599, tarifa: { nombre: "Centro y Litoral",            sucursal:  9300, domicilio: 12700 } },
  { desde: 3600, hasta: 4799, tarifa: { nombre: "Norte",                       sucursal: 10450, domicilio: 14300 } },
  { desde: 4800, hasta: 9499, tarifa: { nombre: "Córdoba, Cuyo y Patagonia",   sucursal: 11780, domicilio: 15300 } },
];

/** Tarifa para ese código postal de 4 números, o null si no existe. */
export function buscarTarifa(cp: string): TarifaZona | null {
  if (!/^\d{4}$/.test(cp)) return null;
  const n = Number(cp);
  return ZONAS.find((z) => n >= z.desde && n <= z.hasta)?.tarifa ?? null;
}
