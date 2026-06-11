export const CAN_BE_NULLED = Symbol("CAN_BE_NULLED");

export abstract class CanBeNulledTrait {
  static [Symbol.hasInstance](instance: never): boolean {
    return instance !== null && instance[CAN_BE_NULLED] === true;
  }
}
