// Estado de interfaz: no conoce la API, no reintenta ni modifica solicitudes.
export function createPendingNotice(onVisibilityChange: (visible: boolean) => void) {
  let timer: ReturnType<typeof globalThis.setTimeout> | undefined;
  let pending = false;

  function cancelTimer() {
    if (timer !== undefined) globalThis.clearTimeout(timer);
    timer = undefined;
  }

  return {
    start() {
      cancelTimer();
      pending = true;
      onVisibilityChange(false);
      timer = globalThis.setTimeout(() => {
        timer = undefined;
        if (pending) onVisibilityChange(true);
      }, 5000);
    },
    finish() {
      const wasPending = pending;
      pending = false;
      cancelTimer();
      if (wasPending) onVisibilityChange(false);
    },
    dispose() {
      pending = false;
      cancelTimer();
    },
  };
}
