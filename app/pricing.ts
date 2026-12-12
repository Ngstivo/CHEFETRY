export function minor(input: string) {
  if (!/^\d{1,10}([.,]\d{1,2})?$/.test(input)) throw Error("Invalid price");
  const [major, fraction = ""] = input.split(/[.,]/);
  return BigInt(major) * 100n + BigInt(fraction.padEnd(2, "0"));
}
export function money(value: number | bigint, currency: string) {
  const cents = BigInt(value);
  return (
    (cents / 100n).toString() +
    "." +
    (cents % 100n).toString().padStart(2, " ").replace(" ", "0") +
    " " +
    currency
  );
}
export function total(
  base: number,
  per: boolean,
  guests: number,
  extras: number[],
) {
  return (
    BigInt(base) * BigInt(per ? guests : 1) +
    extras.reduce((a, b) => a + BigInt(b), 0n)
  );
}
