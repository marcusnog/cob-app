const fs = require("fs");
const path = require("path");

const dirs = [
  "node_modules",
  "apps/auth-service/node_modules",
  "apps/api-gateway/node_modules",
  "apps/company-service/node_modules",
  "apps/import-service/node_modules",
  "apps/billing-service/node_modules",
  "apps/notification-service/node_modules",
  "apps/ai-negotiation-service/node_modules",
  "apps/report-service/node_modules",
  "packages/shared-types/node_modules",
  "packages/database/node_modules",
  "web/node_modules",
];

const root = path.join(__dirname, "..");
for (const dir of dirs) {
  const full = path.join(root, dir);
  try {
    fs.rmSync(full, { recursive: true, force: true });
    console.log("Removed:", dir);
  } catch (e) {
    if (e.code !== "ENOENT") console.warn("Could not remove", dir, e.message);
  }
}
