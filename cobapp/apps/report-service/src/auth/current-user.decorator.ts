import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { TokenPayload } from "@debtflow/shared-types";

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): TokenPayload =>
    ctx.switchToHttp().getRequest().user
);
