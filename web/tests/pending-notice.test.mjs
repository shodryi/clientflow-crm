import assert from "node:assert/strict";
import { test } from "node:test";
import { createPendingNotice } from "../src/lib/pending-notice.ts";

function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const visibility = [];
  return { visibility, notice: createPendingNotice((visible) => visibility.push(visible)) };
}

test("una respuesta rápida cancela el aviso antes del umbral", (t) => {
  const { visibility, notice } = setup(t);
  notice.start();
  t.mock.timers.tick(100);
  notice.finish();
  t.mock.timers.tick(10000);
  assert.deepEqual(visibility, [false, false]);
});

for (const result of ["éxito", "error"]) {
  test(`una respuesta lenta muestra el aviso a los 5000 ms y lo oculta al terminar con ${result}`, (t) => {
    const { visibility, notice } = setup(t);
    notice.start();
    t.mock.timers.tick(4999);
    assert.deepEqual(visibility, [false]);
    t.mock.timers.tick(1);
    assert.deepEqual(visibility, [false, true]);
    // Ambos resultados recorren el mismo finally del formulario.
    notice.finish();
    t.mock.timers.tick(10000);
    assert.deepEqual(visibility, [false, true, false]);
  });
}

test("un error rápido no deja un aviso tardío", (t) => {
  const { visibility, notice } = setup(t);
  notice.start();
  t.mock.timers.tick(4999);
  notice.finish();
  t.mock.timers.tick(1);
  assert.deepEqual(visibility, [false, false]);
});

test("cada nuevo intento reinicia el temporizador completo", (t) => {
  const { visibility, notice } = setup(t);
  notice.start();
  t.mock.timers.tick(4000);
  notice.start();
  t.mock.timers.tick(4999);
  assert.deepEqual(visibility, [false, false]);
  t.mock.timers.tick(1);
  assert.deepEqual(visibility, [false, false, true]);
});

for (const elapsed of [1000, 5000]) {
  test(`el desmontaje a los ${elapsed} ms cancela el temporizador y descarta la finalización tardía`, (t) => {
    const { visibility, notice } = setup(t);
    notice.start();
    t.mock.timers.tick(elapsed);
    notice.dispose();
    const before = [...visibility];
    t.mock.timers.tick(10000);
    notice.finish();
    assert.deepEqual(visibility, before);
  });
}

test("el controlador tolera el ciclo de limpieza inicial de StrictMode", (t) => {
  const { visibility, notice } = setup(t);
  notice.dispose();
  notice.start();
  t.mock.timers.tick(5000);
  notice.finish();
  assert.deepEqual(visibility, [false, true, false]);
});
