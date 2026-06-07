import type { Request, Response, RequestHandler } from "express";
import httpProxy from "http-proxy";
import CircuitBreaker from "opossum";

const proxyServer = httpProxy.createProxyServer({
  xfwd: true,
  proxyTimeout: 10_000,
  timeout: 12_000,
});

const breakers = new Map<string, CircuitBreaker<[Request, Response], void>>();

/**
 * Closes circuit breakers that are open. If serviceKey is provided, resets only that breaker.
 * @param serviceKey Optional breaker key (e.g. "auth", "company"); omit to reset all.
 * @returns List of service keys that were closed.
 */
export function resetCircuitBreaker(serviceKey?: string): string[] {
  const reset: string[] = [];
  const keys = serviceKey ? [serviceKey] : Array.from(breakers.keys());
  for (const key of keys) {
    const breaker = breakers.get(key);
    if (breaker?.opened) {
      breaker.close();
      reset.push(key);
    }
  }
  return reset;
}

export function getCircuitBreakerStats(): Record<
  string,
  { opened: boolean; halfOpen: boolean; stats: Record<string, number> }
> {
  const out: Record<
    string,
    { opened: boolean; halfOpen: boolean; stats: Record<string, number> }
  > = {};
  breakers.forEach((b, key) => {
    out[key] = {
      opened: b.opened,
      halfOpen: b.halfOpen,
      stats: {
        fires: b.stats.fires,
        failures: b.stats.failures,
        successes: b.stats.successes,
        rejects: b.stats.rejects,
        timeouts: b.stats.timeouts,
      },
    };
  });
  return out;
}

/**
 * Proxies to target with Opossum circuit breaker (timeout 12s aligned with proxy, volumeThreshold 5).
 */
export function createBreakingProxy(
  targetBase: string,
  breakerKey: string,
  serviceLabel: string
): RequestHandler {
  const target = targetBase.replace(/\/$/, "");

  let breaker = breakers.get(breakerKey);
  if (!breaker) {
    breaker = new CircuitBreaker<[Request, Response], void>(
      async (req: Request, res: Response) => {
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const finish = (err?: Error) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            res.removeListener("finish", onFinish);
            res.removeListener("close", onClose);
            if (err) reject(err);
            else resolve();
          };

          const onFinish = () => finish();
          const onClose = () => finish();

          const timer = setTimeout(
            () => finish(new Error("upstream_timeout")),
            10_000
          );

          res.once("finish", onFinish);
          res.once("close", onClose);

          proxyServer.web(req, res, { target, changeOrigin: true }, (err) => {
            if (err) finish(err);
          });
        });
      },
      {
        // Must be >= inner proxy completion window (10s) or slow routes (e.g. login) trip as timeouts.
        timeout: 12_000,
        errorThresholdPercentage: 50,
        resetTimeout:
          process.env.NODE_ENV === "development" ? 5_000 : 30_000,
        // Opossum defaults volumeThreshold to 0 if omitted; then fires < 0 is never true, so ONE failure
        // is 100% error rate and opens the circuit immediately. Require a few samples first.
        volumeThreshold: 5,
      }
    );

    breaker.fallback((_req: Request, res: Response) => {
      if (!res.headersSent) {
        res.status(503).json({
          error: "service_circuit_open",
          service: serviceLabel,
          message: "Circuit breaker is open",
        });
      }
    });

    breaker.on("open", () => {
      console.warn(`[Gateway] Circuit OPEN: ${serviceLabel} (${breakerKey})`);
    });

    breakers.set(breakerKey, breaker);
  }

  const b = breaker!;

  return (req, res) => {
    const r = req as Request & { timedout?: boolean };
    if (r.timedout) {
      if (!res.headersSent) {
        res.status(504).json({
          error: "gateway_timeout",
          message: "Request timed out at gateway",
        });
      }
      return;
    }

    b.fire(req, res).catch((err: Error) => {
      console.error(`[Gateway] Proxy error [${serviceLabel}]:`, err.message);
      if (!res.headersSent) {
        res.status(502).json({
          error: "upstream_unavailable",
          service: serviceLabel,
          message: err.message,
        });
      }
    });
  };
}
