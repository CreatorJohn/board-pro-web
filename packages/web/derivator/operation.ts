import {
  BinaryFn,
  Constant,
  Derivable,
  Empty,
  UnaryFn,
  Variable,
  VarValues,
} from "./derivable";

export class Add<X extends Derivable, Y extends Derivable> extends BinaryFn<
  X,
  Y
> {
  protected CAN_BE_NULLED: boolean = true;

  constructor(x: X);
  constructor(x: X, y: Y);
  constructor(x?: X, y?: Y) {
    super("+", x, y);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["evaluate_"](values);
    const y = this.y["evaluate_"](values);

    return x.map((x, y) => x + y, y);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    return new Add(
      this.x["derivate_"](variable),
      this.y["derivate_"](variable),
    );
  }

  public format(): string {
    return this.x.format() + " + " + this.y.format();
  }
}

export class Sub<X extends Derivable, Y extends Derivable> extends BinaryFn<
  X,
  Y
> {
  protected CAN_BE_NULLED: boolean = true;

  constructor(x: X);
  constructor(x: X, y: Y);
  constructor(x?: X, y?: Y) {
    super("-", x, y);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    return new Constant(
      this.x["evaluate_"](values).get() - this.y["evaluate_"](values).get(),
    );
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["derivate_"](variable);
    const y = this.y["derivate_"](variable);

    return new Sub(x, y);
  }

  public format(): string {
    const x = this.x;
    const y = this.y;

    let result = "";

    if (y instanceof Add) result += `(${x.format()})`;

    return x.format() + " - " + result;
  }
}

export class Neg<X extends Derivable> extends UnaryFn<X> {
  protected CAN_BE_NULLED: boolean = true;

  constructor();
  constructor(x: X);
  constructor(x?: X) {
    super("neg", x);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty) throw this.NoValue();

    const value = this.x["evaluate_"](values);

    return value.map((it) => -it);
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty) throw this.NoValue();

    const x = this.x["derivate_"](variable);

    return new Neg(x);
  }

  public format(): string {
    return "-" + this.x.format();
  }
}

export class Mul<X extends Derivable, Y extends Derivable> extends BinaryFn<
  X,
  Y
> {
  protected CAN_BE_NULLED: boolean = true;

  constructor(x: X);
  constructor(x: X, y: Y);
  constructor(x?: X, y?: Y) {
    super("*", x, y);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["evaluate_"](values);
    const y = this.y["evaluate_"](values);

    return new Constant(x.get() * y.get());
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["derivate_"](variable);
    const y = this.y["derivate_"](variable);

    return new Mul(x, y);
  }

  public format(): string {
    const x = this.x;
    const y = this.y;

    let xResult = x.format();
    let yResult = y.format();

    if (x instanceof Constant && y instanceof Variable)
      return `${xResult}${yResult}`;

    if (x instanceof Add) xResult = `(${xResult})`;
    else if (x instanceof Sub) xResult = `(${xResult})`;

    if (y instanceof Add) yResult = `(${yResult})`;
    else if (y instanceof Sub) yResult = `(${yResult})`;

    if (x instanceof Constant) return `${xResult}*${yResult}`;

    return xResult + " * " + yResult;
  }
}

export class Div<X extends Derivable, Y extends Derivable> extends BinaryFn<
  X,
  Y
> {
  protected CAN_BE_NULLED: boolean = false;

  constructor(x: X);
  constructor(x: X, y: Y);
  constructor(x?: X, y?: Y) {
    super("/", x, y);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["evaluate_"](values);
    const y = this.y["evaluate_"](values);

    return new Constant(x.get() / y.get());
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["derivate_"](variable);
    const y = this.y["derivate_"](variable);

    return new Div(x, y);
  }

  public format(): string {
    throw new Error("Method not implemented.");
  }
}

export class Exp<X extends Derivable, Y extends Derivable> extends BinaryFn<
  X,
  Y
> {
  protected CAN_BE_NULLED: boolean = false;

  constructor(x: X);
  constructor(x: X, y: Y);
  constructor(x?: X, y?: Y) {
    super("^", x, y);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["evaluate_"](values);
    const y = this.y["evaluate_"](values);

    return new Constant(Math.pow(x.get(), y.get()));
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["derivate_"](variable);
    const y = this.y["derivate_"](variable);

    return new Mul(x, y);
  }

  public format(): string {
    const x = this.x;
    const y = this.y;

    let xResult = x.format();
    let yResult = y.format();

    if (x! instanceof Constant && x! instanceof Variable)
      xResult = `(${xResult})`;
    if (y! instanceof Constant && y! instanceof Variable)
      yResult = `(${yResult})`;

    return xResult + "^" + yResult;
  }
}

export class NRoot<X extends Derivable, Y extends Derivable> extends BinaryFn<
  X,
  Y
> {
  protected CAN_BE_NULLED: boolean = false;

  constructor(x: X);
  constructor(x: X, y: Y);
  constructor(x?: X, y?: Y) {
    super("√", x, y);
  }

  protected evaluate_(values: VarValues): Constant {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["evaluate_"](values);
    const y = this.y["evaluate_"](values);

    return new Constant(Math.pow(x.get(), 1 / y.get()));
  }

  protected derivate_(variable: Variable): Derivable {
    if (this.x instanceof Empty || this.y instanceof Empty)
      throw this.NoValue();

    const x = this.x["derivate_"](variable);
    const y = this.y["derivate_"](variable);

    return new NRoot(x, y);
  }

  public format(): string {
    const x = this.x;
    const y = this.y;

    let xResult = x.format();
    let yResult = y.format();

    if (x! instanceof Constant && x! instanceof Variable)
      xResult = `(${xResult})`;

    if (y! instanceof Constant && y! instanceof Variable)
      yResult = `(${yResult})`;

    return xResult + "√" + yResult;
  }
}
