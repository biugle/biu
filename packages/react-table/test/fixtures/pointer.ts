// jsdom's native PointerEvent defaults to a non-primary pointer. The resize
// scenarios simulate a single active pointer unless a test opts out.
export function primaryPointerEvent(Pointer: typeof PointerEvent) {
  return class extends Pointer {
    constructor(type: string, init?: PointerEventInit) {
      super(type, { isPrimary: true, ...init });
    }
  };
}
