/**
 * Amounts are always decimal strings at the API boundary ("4.20") and
 * bigint base units internally. Floats never touch money.
 */
export type DecimalString = `${number}`;

const DECIMAL = /^\d+(\.\d+)?$/;

export function toBaseUnits(amount: string, decimals: number): bigint {
  const trimmed = amount.trim();
  if (!DECIMAL.test(trimmed)) throw new Error(`Invalid amount "${amount}". Use a decimal string such as "4.20".`);
  const [whole = "0", frac = ""] = trimmed.split(".");
  if (frac.length > decimals) throw new Error(`Amount "${amount}" has more than ${decimals} decimal places.`);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0");
}

export function fromBaseUnits(units: bigint, decimals: number): string {
  const negative = units < 0n;
  const abs = negative ? -units : units;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = (abs % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${frac ? "." + frac : ""}`;
}

/** Parses "2.00 USDC" into its parts. */
export function parseMoney(value: string): { amount: string; currency: string } {
  const m = value.trim().match(/^(\d+(?:\.\d+)?)\s*([A-Z]{3,5})$/);
  if (!m) throw new Error(`Expected an amount like "2.00 USDC", got "${value}".`);
  return { amount: m[1]!, currency: m[2]! };
}
