import { Controller, Post, Get, Param, Body, UseGuards } from "@nestjs/common";
import { NegotiationService } from "./negotiation.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { TokenPayload } from "@debtflow/shared-types";

@Controller("sessions")
@UseGuards(JwtAuthGuard)
export class NegotiationController {
  constructor(private readonly negotiation: NegotiationService) {}

  @Post()
  async create(
    @Body() body: { debtorId: string; channel: string },
    @CurrentUser() user: TokenPayload
  ) {
    return this.negotiation.createSession(body.debtorId, body.channel, user);
  }

  @Post(":id/messages")
  async addMessage(
    @Param("id") id: string,
    @Body() body: { content: string; role: string },
    @CurrentUser() user: TokenPayload
  ) {
    return this.negotiation.processMessage(id, body.content, user);
  }

  @Get(":id")
  async getSession(
    @Param("id") id: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.negotiation.getSession(id, user);
  }

  @Get("debtor/:debtorId")
  async getDebtorSessions(
    @Param("debtorId") debtorId: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.negotiation.getDebtorSessions(debtorId, user);
  }
}
