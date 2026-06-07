import { Controller, Get, UseGuards } from "@nestjs/common";
import { ReportsService } from "./reports.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { TokenPayload } from "@debtflow/shared-types";

@Controller("dashboard")
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get("stats")
  async getStats(@CurrentUser() user: TokenPayload) {
    return this.reports.getDashboardStats(user.tenantId);
  }
}
