import {
  BinaryFn,
  Constant,
  Derivable,
  Empty,
  UnaryFn,
  Variable,
  VarValues,
} from "./derivable";
import { Exp, Mul, Neg, Div, Add, Sub } from "./operation";
import { toBasePeriod } from "./utils";

export class Sin<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = true;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("sin", x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);
    const baseValue = toBasePeriod(value.get(), 0, 2 * Math.PI);

    if (baseValue === 0) return Constant.zero();
    if (baseValue === Math.PI / 2) return Constant.one();
    if (baseValue === Math.PI) return Constant.zero();
    if (baseValue === (3 * Math.PI) / 2) return new Constant(-1);
    if (baseValue === 2 * Math.PI) return Constant.zero();

    return value.map(Math.sin);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    return new Mul(new Cos(this.x), this.x["derivate_"](variable));
  }
}

export class Cos<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = true;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("cos", x);
  }

  public evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);
    const baseValue = toBasePeriod(value.get(), 0, 2 * Math.PI);

    if (baseValue === 0) return Constant.one();
    if (baseValue === Math.PI / 2) return Constant.zero();
    if (baseValue === Math.PI) return new Constant(-1);
    if (baseValue === (3 * Math.PI) / 2) return Constant.zero();
    if (baseValue === 2 * Math.PI) return Constant.one();

    return value.map(Math.cos);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    return new Mul(new Neg(new Sin(this.x)), this.x["derivate_"](variable));
  }
}

export class Tan<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = false;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("tan", x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);
    const baseValue = toBasePeriod(value.get(), -Math.PI / 2, Math.PI / 2);

    if (baseValue === -Math.PI / 4) return new Constant(-1);
    if (baseValue === 0) return Constant.zero();
    if (baseValue === Math.PI / 4) return Constant.one();

    return value.map(Math.tan);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    // d/dx tan(u) = sec^2(u) * du/dx = 1/cos^2(u) * du/dx
    return new Div(
      this.x["derivate_"](variable),
      new Exp(new Cos(this.x), new Constant(2)),
    );
  }
}

export class Asin<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = false;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("asin", x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);

    if (value.get() === -1) return new Constant(-Math.PI / 2);
    if (value.get() === 0) return Constant.zero();
    if (value.get() === 1) return new Constant(Math.PI / 2);

    return value.map(Math.asin);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    // d/dx asin(u) = 1/sqrt(1-u^2) * du/dx
    // using ^0.5 for sqrt as NRoot is available but Exp(u, 0.5) is easier
    return new Div(
      this.x["derivate_"](variable),
      new Exp(
        new Sub(Constant.one(), new Exp(this.x, new Constant(2))),
        new Constant(0.5),
      ),
    );
  }
}

export class Acos<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = false;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("acos", x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);

    if (value.get() === -1) return Constant.pi();
    if (value.get() === 0) return new Constant(Math.PI / 2);
    if (value.get() === 1) return Constant.zero();

    return value.map(Math.acos);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    // d/dx acos(u) = -1/sqrt(1-u^2) * du/dx
    return new Neg(
      new Div(
        this.x["derivate_"](variable),
        new Exp(
          new Sub(Constant.one(), new Exp(this.x, new Constant(2))),
          new Constant(0.5),
        ),
      ),
    );
  }
}

export class Atan<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = false;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("atan", x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);

    if (value.get() === -1) return new Constant(-Math.PI / 4);
    if (value.get() === 0) return Constant.zero();
    if (value.get() === 1) return new Constant(Math.PI / 4);

    return value.map(Math.atan);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    // d/dx atan(u) = 1/(1+u^2) * du/dx
    return new Div(
      this.x["derivate_"](variable),
      new Add(Constant.one(), new Exp(this.x, new Constant(2))),
    );
  }
}

export class Ln<X extends Derivable> extends BinaryFn<Constant, X> {
  protected CAN_BE_NULLED: boolean = false;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("ln", new Constant(Math.E), x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.y instanceof Empty) throw this.NoValue();

    const value = this.y["evaluate_"](values);
    const rem = value.get() % Math.E;

    if (rem === 0) return new Constant((value.get() - rem) / Math.E);

    return value.map(Math.log);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.y instanceof Empty) throw this.NoValue();

    const dy = this.y["derivate_"](variable);
    // d/dx ln(u) = u'/u
    return new Div(dy, this.y);
  }

  public format(): string {
    if (this.y instanceof Constant && this.y.get() === Math.E) return "1";
    if (this.y instanceof Constant && this.y.get() === 1) return "0";
    if (this.y instanceof Exp) {
      return new Mul(this.y["y"], this.y["x"]).format();
    }

    return `ln(${this.y.format()})`;
  }
}
