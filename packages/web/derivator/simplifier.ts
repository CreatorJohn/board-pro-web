import { Constant, Derivable, Empty, Variable } from "./derivable";
import { Acos, Asin, Atan, Cos, Ln, Sin, Tan } from "./functions";
import { Add, Div, Exp, Mul, Neg, Sub } from "./operation";
import { toBasePeriod } from "./utils";

export function simplify(fn: Derivable): Derivable {
  if (fn instanceof Empty) return new Empty();
  else if (fn instanceof Variable) return new Variable(fn["name"]);
  else if (fn instanceof Constant) {
    if (fn.get() < 0) return new Neg(new Constant(Math.abs(fn.get())));

    return new Constant(fn.get());
  } else if (fn instanceof Neg) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant && x.get() === 0) return Constant.zero();

    if (x instanceof Neg) return x["x"];

    return new Neg(x);
  } else if (fn instanceof Sin) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      const baseX = toBasePeriod(x.get(), 0, 2 * Math.PI);

      switch (baseX) {
        case 0:
          return Constant.zero();
        case Math.PI / 2:
          return Constant.one();
        case Math.PI:
          return Constant.zero();
        case (3 * Math.PI) / 2:
          return new Neg(Constant.one());
        case 2 * Math.PI:
          return Constant.zero();
        default:
          return simplify(x.map(Math.sin));
      }
    }

    if (x instanceof Neg) return simplify(new Neg(new Sin(x["x"])));

    return new Sin(x);
  } else if (fn instanceof Cos) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      const baseX = toBasePeriod(x.get(), 0, 2 * Math.PI);

      switch (baseX) {
        case 0:
          return Constant.one();
        case Math.PI / 2:
          return Constant.zero();
        case Math.PI:
          return new Neg(Constant.one());
        case (3 * Math.PI) / 2:
          return Constant.zero();
        case 2 * Math.PI:
          return Constant.one();
        default:
          return simplify(x.map(Math.cos));
      }
    }

    if (x instanceof Neg) return new Cos(x["x"]);

    return new Cos(x);
  } else if (fn instanceof Tan) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      const baseX = toBasePeriod(x.get(), -Math.PI / 2, Math.PI / 2);

      switch (baseX) {
        case 0:
          return Constant.zero();
        case Math.PI / 4:
          return Constant.one();
        default:
          return simplify(x.map(Math.tan));
      }
    }

    if (x instanceof Neg) return simplify(new Neg(new Tan(x["x"])));

    return new Tan(x);
  } else if (fn instanceof Asin) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      switch (x.get()) {
        case 0:
          return Constant.zero();
        case 1:
          return new Constant(Math.PI / 4);
        default:
          return simplify(x.map(Math.asin));
      }
    }

    if (x instanceof Neg) return simplify(new Neg(new Asin(x["x"])));

    return new Asin(x);
  } else if (fn instanceof Acos) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      switch (x.get()) {
        case 0:
          return new Constant(Math.PI / 2);
        case 1:
          return Constant.zero();
        default:
          return simplify(x.map(Math.asin));
      }
    }

    if (x instanceof Neg) return simplify(new Neg(new Asin(x["x"])));

    return new Asin(x);
  } else if (fn instanceof Atan) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      switch (x.get()) {
        case 0:
          return Constant.zero();
        case 1:
          return new Constant(Math.PI / 4);
        default:
          return simplify(x.map(Math.atan));
      }
    }

    if (x instanceof Neg) return simplify(new Neg(new Asin(x["x"])));

    return new Asin(x);
  } else if (fn instanceof Ln) {
    const x = simplify(fn["x"]);

    if (x instanceof Constant) {
      switch (x.get()) {
        case 1:
          return Constant.zero();
        case Math.E:
          return Constant.one();
        default:
          return simplify(x.map(Math.log));
      }
    }

    if (x instanceof Exp) return simplify(new Mul(x["y"], new Ln(x["x"])));

    return new Ln(x);
  } else if (fn instanceof Add) {
    const x = simplify(fn["x"]);
    const y = simplify(fn["y"]);

    if (x instanceof Constant && y instanceof Constant)
      return x.map((x, y) => x + y, y);

    if (x.equals(y)) return simplify(new Mul(new Constant(2), x));

    if (x instanceof Constant && x.get() === 0) return y;
    if (y instanceof Constant && y.get() === 0) return x;

    if (x instanceof Ln && y instanceof Ln)
      return simplify(new Ln(new Mul(x["y"], y["y"])));

    if (x instanceof Neg && y instanceof Neg)
      return simplify(new Neg(new Add(x["x"], y["x"])));
    if (x instanceof Neg) return simplify(new Sub(y, x["x"]));
    if (y instanceof Neg) return simplify(new Sub(x, y["x"]));

    return new Add(x, y);
  } else if (fn instanceof Sub) {
    const x = simplify(fn["x"]);
    const y = simplify(fn["y"]);

    if (x instanceof Constant && y instanceof Constant)
      return x.map((x, y) => x - y, y);

    if (x.equals(y) && x["CAN_BE_NULLED"]) return Constant.zero();

    if (x instanceof Constant && x.get() === 0) return simplify(new Neg(y));
    if (y instanceof Constant && y.get() === 0) return x;

    if (x instanceof Ln && y instanceof Ln)
      return simplify(new Ln(new Div(x, y)));

    if (x instanceof Neg && y instanceof Neg)
      return simplify(new Neg(new Sub(x["x"], y["x"])));
    if (x instanceof Neg) return simplify(new Neg(new Add(x["x"], y)));
    if (y instanceof Neg) return simplify(new Add(x, y["x"]));

    return new Sub(x, y);
  } else if (fn instanceof Mul) {
    const x = simplify(fn["x"]);
    const y = simplify(fn["y"]);

    if (x instanceof Constant && y instanceof Constant)
      return x.map((x, y) => x * y, y);

    const same = x.equals(y);

    if (same && x instanceof Exp)
      return simplify(new Exp(x["x"], new Mul(new Constant(2), x["y"])));
    if (same) return simplify(new Mul(new Constant(2), x));

    if (y instanceof Constant) return simplify(new Mul(y, x));

    if (x instanceof Constant && x.get() === 0 && y["CAN_BE_NULLED"])
      return Constant.zero();
    if (y instanceof Constant && y.get() === 0 && x["CAN_BE_NULLED"])
      return Constant.zero();

    if (x instanceof Constant && x.get() === 1) return y;
    if (y instanceof Constant && y.get() === 1) return x;

    if (x instanceof Neg && y instanceof Neg)
      return simplify(new Mul(x["x"], y["x"]));
    if (x instanceof Neg) return simplify(new Neg(new Mul(x["x"], y)));
    if (y instanceof Neg) return simplify(new Neg(new Mul(x, y["x"])));

    if (x instanceof Exp && y instanceof Exp && x["x"].equals(y["x"]))
      return simplify(new Exp(x["x"], new Add(x["y"], y["y"])));
    if (x instanceof Exp && y instanceof Exp && x["y"].equals(y["y"]))
      return simplify(new Exp(new Mul(x["x"], y["x"]), x["y"]));
  }

  throw new Error("This function simplification is not implemented yet!");
}
