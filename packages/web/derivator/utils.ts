export function toBasePeriod(value: number, a: number, b: number): number {
  if (b <= a) throw new Error("Invalid bounds!");

  const period = b - a;

  if (a <= value && value <= b) return value;

  return a + ((((value - a) % period) + period) % period);
}
