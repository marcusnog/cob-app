import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { DebtorsService } from "./debtors.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { TokenPayload } from "@debtflow/shared-types";

@Controller("debtors")
@UseGuards(JwtAuthGuard)
export class DebtorsController {
  constructor(private readonly debtors: DebtorsService) {}

  @Get()
  async list(
    @Query("walletId") walletId: string,
    @Query("status") status: string,
    @Query("search") search: string,
    @Query("page") page = "1",
    @Query("limit") limit = "20",
    @CurrentUser() user: TokenPayload
  ) {
    return this.debtors.list(
      user,
      { walletId, status, search },
      { page: +page, limit: +limit }
    );
  }

  @Get(":id")
  async getOne(@Param("id") id: string, @CurrentUser() user: TokenPayload) {
    return this.debtors.getOne(id, user);
  }
}
