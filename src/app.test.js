const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("./app");

// GET / không truy cập database nên chạy được không cần DB (kể cả trên CI)
const getRoot = async () => {
  const server = app.listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    return await fetch(`http://localhost:${server.address().port}/`);
  } finally {
    server.close();
  }
};

test("header bảo mật của helmet có trên mọi response, không còn X-Powered-By", async () => {
  const res = await getRoot();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-powered-by"), null);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.match(res.headers.get("strict-transport-security") ?? "", /max-age=\d+/);
  assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
});

test("ảnh hồ sơ nhúng được từ domain FE khác (Cross-Origin-Resource-Policy: cross-origin)", async () => {
  const res = await getRoot();
  assert.equal(res.headers.get("cross-origin-resource-policy"), "cross-origin");
});
