import { Catch, ArgumentsHost } from "@nestjs/common";
import { Response } from "express";
import { BaseExceptionFilter } from "@nestjs/core";

/** Handles "request aborted" when client closes connection before response (e.g. navigate away, timeout) */
@Catch()
export class HttpAbortedFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const isAborted =
      exception instanceof Error &&
      (exception.message === "request aborted" ||
        exception.message?.includes("aborted"));

    if (isAborted) {
      const ctx = host.switchToHttp();
      const response = ctx.getResponse<Response>();
      if (!response.headersSent) {
        try {
          response.status(499).end(); // 499 Client Closed Request
        } catch {
          // Connection already closed, ignore
        }
      }
      return;
    }

    super.catch(exception, host);
  }
}
