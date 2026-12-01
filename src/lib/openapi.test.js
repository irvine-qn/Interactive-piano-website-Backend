const test = require("node:test");
const assert = require("node:assert/strict");
const { API_ROUTERS } = require("../app");
const { openapiSpec } = require("./openapi");
const { requireAuth, optionalAuth } = require("../common/middlewares/auth.middleware");

const METHODS = ["get", "post", "put", "patch", "delete"];
const API_BASE = "/api/v1"; // server chính trong openapi.yaml; riêng "/" có servers riêng

// "/api/v1" + "/sheets/:id" -> "GET /api/v1/sheets/{id}"
const routesInCode = () => {
  const routes = ["GET /"]; // app.get("/") trong src/app.js
  for (const [prefix, router] of API_ROUTERS) {
    for (const layer of router.stack) {
      if (!layer.route) continue;
      const path = `${prefix}${layer.route.path}`.replace(/:(\w+)/g, "{$1}");
      for (const method of Object.keys(layer.route.methods)) routes.push(`${method.toUpperCase()} ${path}`);
    }
  }
  return routes.sort();
};

const operationsInSpec = () =>
  Object.entries(openapiSpec.paths)
    .flatMap(([path, item]) =>
      METHODS.filter((method) => item[method]).map((method) => `${method.toUpperCase()} ${path === "/" ? "/" : API_BASE + path}`),
    )
    .sort();

test("mọi route trong code đều có trong docs/openapi.yaml và ngược lại", () => {
  const code = routesInCode();
  const spec = operationsInSpec();
  const missingInSpec = code.filter((route) => !spec.includes(route));
  const notInCode = spec.filter((route) => !code.includes(route));
  assert.deepEqual(missingInSpec, [], `Thêm vào docs/openapi.yaml: ${missingInSpec.join(", ")}`);
  assert.deepEqual(notInCode, [], `Có trong docs/openapi.yaml nhưng không có trong code: ${notInCode.join(", ")}`);
});

test("mức xác thực trong docs/openapi.yaml khớp middleware của từng route", () => {
  // Code: requireAuth -> "required", optionalAuth -> "optional", không có -> "none"
  const authInCode = { "GET /": "none" };
  for (const [prefix, router] of API_ROUTERS) {
    for (const layer of router.stack) {
      if (!layer.route) continue;
      const handles = layer.route.stack.map((step) => step.handle);
      const level = handles.includes(requireAuth) ? "required" : handles.includes(optionalAuth) ? "optional" : "none";
      const path = `${prefix}${layer.route.path}`.replace(/:(\w+)/g, "{$1}");
      for (const method of Object.keys(layer.route.methods)) authInCode[`${method.toUpperCase()} ${path}`] = level;
    }
  }
  // Spec: security [] -> "none", có phần tử rỗng {} -> "optional", còn lại (kể cả mặc định ở gốc) -> "required"
  const mismatches = [];
  for (const [path, item] of Object.entries(openapiSpec.paths)) {
    for (const method of METHODS.filter((m) => item[m])) {
      const security = item[method].security ?? openapiSpec.security ?? [];
      const level = security.length === 0 ? "none" : security.some((s) => Object.keys(s).length === 0) ? "optional" : "required";
      const key = `${method.toUpperCase()} ${path === "/" ? "/" : API_BASE + path}`;
      if (authInCode[key] !== level) mismatches.push(`${key}: code ${authInCode[key]}, openapi ${level}`);
    }
  }
  assert.deepEqual(mismatches, []);
});

test("mọi $ref trong docs/openapi.yaml trỏ tới định nghĩa có thật", () => {
  const broken = [];
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    if (typeof node.$ref === "string") {
      const target = node.$ref
        .replace(/^#\//, "")
        .split("/")
        .reduce((current, key) => current?.[key], openapiSpec);
      if (target === undefined) broken.push(node.$ref);
    }
    Object.values(node).forEach(visit);
  };
  visit(openapiSpec);
  assert.deepEqual(broken, []);
});

test("mọi tham số trong đường dẫn ({id}, {kind}) đều được khai báo", () => {
  const resolve = (param) => (param.$ref ? openapiSpec.components.parameters[param.$ref.split("/").pop()] : param);
  const problems = [];
  for (const [path, item] of Object.entries(openapiSpec.paths)) {
    const names = [...path.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
    for (const method of METHODS.filter((m) => item[m])) {
      const declared = [...(item.parameters ?? []), ...(item[method].parameters ?? [])]
        .map(resolve)
        .filter((param) => param.in === "path")
        .map((param) => param.name);
      for (const name of names) if (!declared.includes(name)) problems.push(`${method.toUpperCase()} ${path}: {${name}}`);
    }
  }
  assert.deepEqual(problems, []);
});

test("mỗi thao tác có summary, tag và ít nhất một response", () => {
  for (const [path, item] of Object.entries(openapiSpec.paths)) {
    for (const method of METHODS.filter((m) => item[m])) {
      const operation = item[method];
      assert.ok(operation.summary, `${method} ${path} thiếu summary`);
      assert.ok(operation.tags?.length, `${method} ${path} thiếu tag`);
      assert.ok(Object.keys(operation.responses ?? {}).length, `${method} ${path} thiếu responses`);
    }
  }
});
