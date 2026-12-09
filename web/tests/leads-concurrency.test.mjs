import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext, runInNewContext } from "node:vm";
import ts from "typescript";

// Ejecuta el efecto real de LeadsPage con su query y ApiError originales.
// TypeScript ya es una herramienta del proyecto; no hace falta extraer una
// utilidad de producción ni instalar un entorno DOM para controlar las promesas.
function parse(relativePath) {
  return ts.createSourceFile(relativePath,
    readFileSync(new URL(relativePath, import.meta.url), "utf8"),
    ts.ScriptTarget.Latest, true);
}

const page = parse("../src/pages/LeadsPage.tsx");
const api = parse("../src/lib/api.ts");
const query = page.statements.find((node) =>
  ts.isFunctionDeclaration(node) && node.name?.text === "buildLeadsQuery");
const apiError = api.statements.find((node) =>
  ts.isClassDeclaration(node) && node.name?.text === "ApiError");
const effects = [];
function findEffect(node) {
  if (ts.isCallExpression(node) && node.expression.getText(page) === "useEffect") {
    const dependencies = node.arguments[1];
    if (dependencies && ts.isArrayLiteralExpression(dependencies)
      && dependencies.elements.some((item) => item.getText(page) === "search")) {
      effects.push(node);
    }
  }
  ts.forEachChild(node, findEffect);
}
findEffect(page);
assert.ok(query && apiError);
assert.equal(effects.length, 1, "Debe encontrarse el efecto de carga de leads real");
assert.deepEqual(effects[0].arguments[1].elements.map((item) => item.getText(page)),
  ["page", "limit", "search", "status", "clientId", "sortBy", "sortOrder"]);

function compile(source) {
  return ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.None },
  }).outputText;
}
const effectCode = compile(`${query.getText(page)}\n(${effects[0].arguments[0].getText(page)})`);
const ApiError = runInNewContext(compile(`(${apiError.getText(api).replace(/^export\s+/, "")})`));

const defaults = {
  page: 1, limit: 5, search: "", status: "", clientId: "",
  sortBy: "createdAt", sortOrder: "desc",
};
function emptyPagination(limit = 5) {
  return { total: 0, page: 1, limit, totalPages: 0, hasNextPage: false, hasPreviousPage: false };
}
function response(id, page = 1, limit = 5, total = 1) {
  const totalPages = Math.ceil(total / limit);
  return {
    data: [{ id, name: `Lead ${id}`, email: `lead${id}@example.test`,
      message: "Consulta local", source: "website", status: "new", clientId: null,
      createdAt: "2026-12-01T12:00:00Z", updatedAt: "2026-12-01T12:00:00Z" }],
    pagination: { total, page, limit, totalPages,
      hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
  };
}

function setup(initial = {}) {
  const state = { leads: [], pagination: emptyPagination(), error: "", isLoadingLeads: true, ...initial };
  const requests = [];
  const writes = [];
  let cleanup;
  const setters = Object.fromEntries(Object.keys(state).map((key) => [
    `set${key[0].toUpperCase()}${key.slice(1)}`,
    (value) => { state[key] = structuredClone(value); writes.push(key); },
  ]));
  return {
    requests,
    writes,
    snapshot: () => structuredClone(state),
    start(params = {}) {
      // React limpia el efecto anterior antes de ejecutar el siguiente.
      cleanup?.();
      const context = createContext({
        ...defaults, ...params, ...setters, URLSearchParams, ApiError,
        apiRequest(path, options) {
          let resolve, reject;
          const promise = new RequestPromise((res, rej) => { resolve = res; reject = rej; });
          const request = {
            path, options: structuredClone(options),
            // El await del efecto se registra primero. Esperar la misma promesa
            // permite observar sus escrituras sin sleeps ni relojes arbitrarios.
            async succeed(value) { resolve(value); await promise; },
            async fail(error) { reject(error); await promise.catch(() => {}); },
          };
          requests.push(request);
          return promise;
        },
      });
      // Compartir el realm evita pasos extra de asimilación entre promesas VM/Node.
      const RequestPromise = runInContext("Promise", context);
      const effect = runInContext(effectCode, context);
      cleanup = effect();
      return requests.at(-1);
    },
    invalidate() { cleanup?.(); cleanup = undefined; },
  };
}

function assertResult(harness, result) {
  assert.deepEqual(harness.snapshot(), {
    leads: result.data, pagination: result.pagination, error: "", isLoadingLeads: false,
  });
}

test("una solicitud normal conserva parámetros, resultados y paginación", async () => {
  const harness = setup({ error: "Error anterior" });
  const request = harness.start({ page: 2, limit: 10, search: "  Ana  ",
    status: "contacted", clientId: "7", sortBy: "name", sortOrder: "asc" });
  assert.equal(request.path,
    "/leads?page=2&limit=10&sortBy=name&sortOrder=asc&search=Ana&status=contacted&clientId=7");
  assert.deepEqual(request.options, { auth: true });
  assert.equal(harness.requests.length, 1);
  assert.equal(harness.snapshot().error, "");
  assert.equal(harness.snapshot().isLoadingLeads, true);
  const result = response(2, 2, 10, 23);
  await request.succeed(result);
  assertResult(harness, result);
});

test("dos solicitudes en orden inverso conservan únicamente la respuesta vigente", async () => {
  const harness = setup();
  const a = harness.start({ search: "A" });
  const b = harness.start({ search: "B", page: 3, limit: 10 });
  const current = response(2, 3, 10, 31);
  await b.succeed(current);
  assertResult(harness, current);
  const writeCount = harness.writes.length;
  await a.succeed(response(1));
  assertResult(harness, current);
  assert.equal(harness.writes.length, writeCount, "A no puede escribir ningún estado");
  assert.equal(harness.requests.length, 2);
});

test("cuatro solicitudes consecutivas permiten escrituras únicamente de la última", async () => {
  const harness = setup();
  const [a, b, c, d] = ["A", "B", "C", "D"].map((search) => harness.start({ search }));
  const pending = harness.snapshot();
  await b.succeed(response(2));
  assert.deepEqual(harness.snapshot(), pending);
  const current = response(4, 1, 5, 19);
  await d.succeed(current);
  const writeCount = harness.writes.length;
  await a.succeed(response(1));
  await c.succeed(response(3));
  assertResult(harness, current);
  assert.equal(harness.writes.length, writeCount);
  assert.equal(harness.requests.length, 4);
});

test("un error anterior no muestra errores ni finaliza la carga vigente", async () => {
  const harness = setup();
  const a = harness.start({ status: "new" });
  const b = harness.start({ status: "closed" });
  const pending = harness.snapshot();
  const writeCount = harness.writes.length;
  await a.fail(new ApiError("Error del filtro anterior", 500));
  assert.deepEqual(harness.snapshot(), pending);
  assert.equal(harness.writes.length, writeCount);
  const current = response(2);
  await b.succeed(current);
  assertResult(harness, current);
});

test("una respuesta anterior no cambia datos ni oculta una carga aún pendiente", async () => {
  const seed = response(9, 2, 5, 12);
  const harness = setup({ leads: seed.data, pagination: seed.pagination, isLoadingLeads: false });
  const a = harness.start({ page: 2 });
  const b = harness.start({ page: 3 });
  const pending = harness.snapshot();
  const writeCount = harness.writes.length;
  await a.succeed(response(1, 2, 5, 7));
  assert.deepEqual(harness.snapshot(), pending);
  assert.equal(harness.writes.length, writeCount);
  const current = response(3, 3, 5, 16);
  await b.succeed(current);
  assertResult(harness, current);
});

for (const [kind, error, message] of [
  ["ApiError", new ApiError("Error vigente de la API", 500), "Error vigente de la API"],
  ["error genérico", new Error("Fallo interno"), "No se pudieron cargar los leads."],
]) {
  test(`un ${kind} vigente conserva el manejo de errores original`, async () => {
    const seed = response(9);
    const harness = setup({ leads: seed.data, pagination: seed.pagination });
    const request = harness.start({ limit: 20, page: 3 });
    await request.fail(error);
    assert.deepEqual(harness.snapshot(), {
      leads: [], pagination: emptyPagination(20), error: message, isLoadingLeads: false,
    });
  });
}

for (const outcome of ["éxito", "error"]) {
  test(`el desmontaje o invalidación impide escrituras tardías con ${outcome}`, async () => {
    const harness = setup();
    const request = harness.start();
    harness.invalidate();
    const pending = harness.snapshot();
    const writeCount = harness.writes.length;
    if (outcome === "éxito") await request.succeed(response(1));
    else await request.fail(new ApiError("Error después del desmontaje", 500));
    assert.deepEqual(harness.snapshot(), pending);
    assert.equal(harness.writes.length, writeCount);
  });
}

test("una nueva solicitud después de un error reinicia la carga y puede terminar bien", async () => {
  const harness = setup();
  await harness.start().fail(new ApiError("Error inicial", 500));
  assert.equal(harness.snapshot().error, "Error inicial");
  const request = harness.start({ search: "Recuperación" });
  assert.equal(harness.snapshot().error, "");
  assert.equal(harness.snapshot().isLoadingLeads, true);
  const current = response(2);
  await request.succeed(current);
  assertResult(harness, current);
});

for (const outcome of ["éxito", "error"]) {
  test(`un ${outcome} anterior no sustituye el error de la solicitud vigente`, async () => {
    const harness = setup();
    const a = harness.start({ search: "A" });
    const b = harness.start({ search: "B", limit: 10 });
    await b.fail(new ApiError("Error vigente", 400));
    const current = harness.snapshot();
    const writeCount = harness.writes.length;
    if (outcome === "éxito") await a.succeed(response(1));
    else await a.fail(new ApiError("Error anterior", 500));
    assert.deepEqual(harness.snapshot(), current);
    assert.equal(harness.writes.length, writeCount);
  });
}

test("la limpieza y nueva ejecución de StrictMode invalidan la primera carga", async () => {
  const harness = setup();
  const first = harness.start();
  harness.invalidate();
  const second = harness.start();
  const pending = harness.snapshot();
  await first.succeed(response(1));
  assert.deepEqual(harness.snapshot(), pending);
  const current = response(2);
  await second.succeed(current);
  assertResult(harness, current);
});

test("limpiar filtros conserva la query predeterminada y descarta la página anterior", async () => {
  const harness = setup();
  const previous = harness.start({ page: 4, limit: 20, status: "lost", clientId: "7",
    sortBy: "updatedAt", sortOrder: "asc", search: "Anterior" });
  const cleared = harness.start();
  assert.equal(cleared.path, "/leads?page=1&limit=5&sortBy=createdAt&sortOrder=desc");
  const current = response(2);
  await cleared.succeed(current);
  await previous.succeed(response(1, 4, 20, 80));
  assertResult(harness, current);
});
