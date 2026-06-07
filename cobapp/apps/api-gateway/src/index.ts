import express from "express";
import timeout from "connect-timeout";
import {
  createBreakingProxy,
  getCircuitBreakerStats,
  resetCircuitBreaker,
} from "./breaking-proxy";

const app = express();
const port = process.env.PORT ?? 3000;

const authUrl = process.env.AUTH_SERVICE_URL ?? "http://localhost:3001";
const companyUrl = process.env.COMPANY_SERVICE_URL ?? "http://localhost:3002";
const importUrl = process.env.IMPORT_SERVICE_URL ?? "http://localhost:3003";
const notificationUrl = process.env.NOTIFICATION_SERVICE_URL ?? "http://localhost:3004";
const billingUrl = process.env.BILLING_SERVICE_URL ?? "http://localhost:3005";
const aiUrl = process.env.AI_NEGOTIATION_SERVICE_URL ?? "http://localhost:3006";
const reportUrl = process.env.REPORT_SERVICE_URL ?? "http://localhost:3007";

app.use(express.json());
app.use(timeout("15s"));
app.use((req, _res, next) => {
  if (!(req as express.Request & { timedout?: boolean }).timedout) {
    return next();
  }
  return undefined;
});

app.use((_req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  if (_req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  return next();
});

app.use("/auth", createBreakingProxy(authUrl, "auth", "auth-service"));
app.use("/imports", createBreakingProxy(importUrl, "import", "import-service"));
app.use("/debtors", createBreakingProxy(companyUrl, "company", "company-service"));
app.use("/companies", createBreakingProxy(companyUrl, "company", "company-service"));
app.use("/billing", createBreakingProxy(billingUrl, "billing", "billing-service"));
app.use("/sessions", createBreakingProxy(aiUrl, "ai-negotiation", "ai-negotiation-service"));
app.use("/webhooks", createBreakingProxy(aiUrl, "ai-negotiation", "ai-negotiation-service"));
app.use(
  "/notifications",
  createBreakingProxy(notificationUrl, "notification", "notification-service")
);
app.use("/dashboard", createBreakingProxy(reportUrl, "report", "report-service"));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/health/circuit-breakers", (_req, res) => {
  res.json({ breakers: getCircuitBreakerStats() });
});

app.all("/health/circuit-breakers/reset", (req, res) => {
  const service = req.query.service as string | undefined;
  const reset = resetCircuitBreaker(service);
  res.json({
    reset,
    message: "Circuit breakers closed",
  });
});

app.get("/health/upstream", async (_req, res) => {
  const services: { name: string; url: string }[] = [
    { name: "auth-service", url: authUrl },
    { name: "company-service", url: companyUrl },
    { name: "import-service", url: importUrl },
    { name: "billing-service", url: billingUrl },
    { name: "ai-negotiation-service", url: aiUrl },
    { name: "notification-service", url: notificationUrl },
    { name: "report-service", url: reportUrl },
  ];

  const results = await Promise.allSettled(
    services.map(async ({ name, url }) => {
      const base = url.replace(/\/$/, "");
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 3000);
      try {
        const r = await fetch(`${base}/health`, { signal: controller.signal });
        clearTimeout(t);
        return { name, ok: r.ok, status: r.status };
      } catch (e) {
        clearTimeout(t);
        return {
          name,
          ok: false,
          reason: e instanceof Error ? e.message : "unknown",
        };
      }
    })
  );

  const body = results.map((r, i) => {
    if (r.status === "fulfilled") return r.value;
    return {
      name: services[i]!.name,
      ok: false,
      reason: String(r.reason),
    };
  });

  res.json({ services: body, timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`API Gateway running on http://localhost:${port}`);
});
