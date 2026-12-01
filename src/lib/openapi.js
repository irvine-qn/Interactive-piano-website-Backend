// Đọc tài liệu API (docs/openapi.yaml) một lần lúc khởi động, dùng cho Swagger UI ở /api/docs (src/app.js).
const fs = require("fs");
const path = require("path");
const YAML = require("yaml");

const OPENAPI_FILE = path.join(__dirname, "../../docs/openapi.yaml");

const openapiSpec = YAML.parse(fs.readFileSync(OPENAPI_FILE, "utf8"));

module.exports = { openapiSpec, OPENAPI_FILE };
