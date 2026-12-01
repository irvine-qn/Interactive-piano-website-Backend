const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const { openapiSpec } = require("./lib/openapi");
const { NODE_ENV, CORS_ORIGINS, TRUST_PROXY } = require("./config/env");
const workspaceRoutes = require("./features/workspace/workspace.routes");
const sheetsRoutes = require("./features/sheets/sheets.routes");
const authRoutes = require("./features/auth/auth.routes");
const uploadsRoutes = require("./features/uploads/uploads.routes");
const usersRoutes = require("./features/users/users.routes");
const {
  notFoundHandler,
  errorHandler,
} = require("./common/middlewares/error.middleware");

// Production phải chỉ rõ domain Frontend, không để mọi trang web gọi API bằng token của người dùng
if (CORS_ORIGINS.length === 0 && NODE_ENV === "production") {
  throw new Error("Missing required environment variable CORS_ORIGIN");
}

const app = express();

// Sau proxy (Railway), IP thật của người dùng nằm trong X-Forwarded-For. Không bật thì rate limit
// (auth.routes.js) thấy mọi request cùng một IP của proxy và chặn chung tất cả người dùng.
if (TRUST_PROXY > 0) app.set("trust proxy", TRUST_PROXY);

// Header bảo mật chuẩn (nosniff, HSTS, chống nhúng iframe...) và bỏ header X-Powered-By.
// Ảnh hồ sơ (GET /users/:id/images/:kind) được trang FE ở domain khác nhúng bằng <img>,
// nên Cross-Origin-Resource-Policy phải là cross-origin (mặc định same-origin sẽ chặn ảnh).
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Không đặt CORS_ORIGIN (local) thì cho mọi domain, để mở FE bằng IP mạng LAN trên điện thoại vẫn gọi được
app.use(cors(CORS_ORIGINS.length > 0 ? { origin: CORS_ORIGINS } : undefined));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Piano Backend is running!",
  });
});

// Thứ tự mount quan trọng (route nào khớp trước). src/lib/openapi.test.js dùng danh sách này
// để so route trong code với docs/openapi.yaml.
const API_ROUTERS = [
  ["/api/v1", workspaceRoutes],
  ["/api/v1", sheetsRoutes],
  ["/api/v1/auth", authRoutes],
  ["/api/v1", uploadsRoutes],
  ["/api/v1/users", usersRoutes],
];
for (const [prefix, router] of API_ROUTERS) app.use(prefix, router);

// Tài liệu API: Swagger UI và bản JSON của docs/openapi.yaml
app.get("/api/docs/openapi.json", (req, res) => res.json(openapiSpec));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapiSpec, { customSiteTitle: "Fiano API docs" }));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
module.exports.API_ROUTERS = API_ROUTERS;
