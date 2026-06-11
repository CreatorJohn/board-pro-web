export type VarValues = { [k: string]: number };

export abstract class Derivable {
  protected abstract readonly CAN_BE_NULLED: boolean;
  protected name: string;

  constructor(name: string) {
    this.name = name;
  }

  protected abstract hasVariable(): boolean;
  protected abstract evaluate_(values: VarValues): Constant;
  protected abstract derivate_(variable: Variable): Derivable;
  public abstract format(): string;

  public async evaluate(values: VarValues): Promise<number> {
    return this.evaluate_(values).get();
  }

  public async derivate(...variables: Variable[]): Promise<Derivable[]> {
    const promises = variables.map(
      (v) =>
        new Promise<[string, Derivable]>((r) => r([v.name, this.derivate_(v)])),
    );

    const results = await Promise.allSettled(promises);
    const errors: PromiseRejectedResult[] = [];
    const successes: PromiseFulfilledResult<[string, Derivable]>[] = [];

    for (const result of results) {
      if (result.status === "fulfilled") successes.push(result);
      else errors.push(result);
    }

    if (errors.length > 0) {
      throw new Error(
        `Derivation failed!\n${errors.map((it) => it.reason).join("\n")}`,
      );
    }

    const obj = Object.fromEntries(successes.map((it) => it.value));

    return variables.map((v) => obj[v.name]);
  }

  public equals(other?: Derivable) {
    return this.name === other?.name;
  }

  protected NoValue(): NoValueProvided {
    return new NoValueProvided(this.name);
  }
}

class NoValueProvided extends Error {
  constructor(valueName: string) {
    super();
    this.message = `Value for '${valueName}' is not provided!`;
    this.name = "NoValueProvided";
    this.cause = undefined;
    this.stack = undefined;
  }
}

export class Empty extends Derivable {
  protected CAN_BE_NULLED: boolean = false;

  constructor() {
    super("empty");
  }

  protected hasVariable(): boolean {
    return true;
  }

  protected evaluate_(): Constant {
    throw this.NoValue();
  }

  protected derivate_(): Derivable {
    throw this.NoValue();
  }

  public format(): string {
    return "?";
  }
}

export abstract class UnaryFn<X extends Derivable> extends Derivable {
  protected x: X | Empty = new Empty();

  constructor(name: string, x: X | Empty = new Empty()) {
    super(name);
    this.x = x;
  }

  protected hasVariable(): boolean {
    if (this.x instanceof Empty) return true;

    const xVar = this.x instanceof Variable;

    return xVar || this.x["hasVariable"]();
  }

  public setX(x: X) {
    this.x = x;
  }

  public format() {
    const value = this.x;

    if (value instanceof Derivable) {
      return `${this.name}(${value.format()})`;
    }

    return `${this.name}(${value ?? ""})`;
  }
}

export class Constant extends UnaryFn<Empty> {
  protected CAN_BE_NULLED: boolean = true;
  private value: number;

  public static zero() {
    return new Constant(0);
  }

  public static one() {
    return new Constant(1);
  }

  public static pi() {
    return new Constant(Math.PI);
  }

  public static e() {
    return new Constant(Math.E);
  }

  constructor(value: number) {
    super(value.toString());
    this.value = value;
  }

  public get(): number {
    if (this.value === undefined) throw this.NoValue();

    return this.value;
  }

  public map(
    fn: (...xs: number[]) => number,
    ...constants: Constant[]
  ): Constant {
    return new Constant(fn(this.value, ...constants.map((it) => it.get())));
  }

  protected hasVariable(): boolean {
    return false;
  }

  protected evaluate_(): Constant {
    return new Constant(this.get());
  }

  protected derivate_(): Derivable {
    return new Constant(0);
  }

  private formatPIFactors(value: number): string | undefined {
    if (value === Math.PI) return "π";

    for (const factor of [2, 3, 4, 6]) {
      if ((factor * Math.PI) % Math.PI !== 0) continue;

      const divisor = (factor * Math.PI) / Math.PI;

      if (divisor > 1) return `${divisor}π/${factor}`;
      else return `π/${factor}`;
    }
  }

  private formatEFactors(value: number): string | undefined {
    if (value === Math.E) return "e";

    if ((1000 * value) % Math.E === 0) {
      return "0." + (1000 * value) / Math.E + "e";
    }
  }

  public format(): string {
    if (this.value === 0) return "0";

    return (
      this.formatEFactors(this.value) ??
      this.formatPIFactors(this.value) ??
      this.value.toFixed(6)
    );
  }

  public equals(other?: Derivable): boolean {
    return other instanceof Constant && this.value === other.value;
  }
}

export class Variable extends UnaryFn<Constant> {
  protected CAN_BE_NULLED: boolean = true;

  constructor(name: string) {
    super(name);
  }

  protected evaluate_(values: { [k: string]: number }): Constant {
    if (this.name! in values) throw this.NoValue();

    return new Constant(values[this.name]);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.equals(variable)) return new Constant(1);

    return new Constant(0);
  }

  public equals(other?: Derivable): boolean {
    return other instanceof Variable && this.name === other.name;
  }
}

export abstract class BinaryFn<
  X extends Derivable,
  Y extends Derivable,
> extends Derivable {
  protected x: X | Empty;
  protected y: Y | Empty;

  constructor(
    name: string,
    x: X | Empty = new Empty(),
    y: Y | Empty = new Empty(),
  ) {
    super(name);
    this.x = x;
    this.y = y;
  }

  protected hasVariable(): boolean {
    if (this.x instanceof Empty || this.y instanceof Empty) return true;
    if (this.x instanceof Variable || this.y instanceof Variable) return true;

    return this.x["hasVariable"]() || this.y["hasVariable"]();
  }

  public setX(x: X) {
    this.x = x;
  }

  public setY(y: Y) {
    this.y = y;
  }
}
