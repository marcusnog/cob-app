import { Controller, Get, Post, Param, Body, UseGuards } from "@nestjs/common";
import { BillingService } from "./billing.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { TokenPayload } from "@debtflow/shared-types";

@Controller("billing")
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get("rules/:walletId")
  async getRule(
    @Param("walletId") walletId: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.billing.getBillingRule(walletId, user);
  }

  @Post("rules")
  async createRule(
    @Body() body: { walletId: string; name: string; steps: unknown[] },
    @CurrentUser() user: TokenPayload
  ) {
    return this.billing.createBillingRule(body, user);
  }

  @Post("manual-trigger/:debtId")
  async manualTrigger(
    @Param("debtId") debtId: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.billing.manualTrigger(debtId, user);
  }

  @Get("history/:debtorId")
  async history(
    @Param("debtorId") debtorId: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.billing.getHistory(debtorId, user);
  }
}
