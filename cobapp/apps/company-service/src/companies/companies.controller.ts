import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
} from "@nestjs/common";
import { CompaniesService } from "./companies.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { TokenPayload } from "@debtflow/shared-types";
import { CreateWalletDto, UpdateWalletDto, UpdateCompanyDto } from "./dto/company.dto";

@Controller("companies")
@UseGuards(JwtAuthGuard)
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get(":id")
  async getCompany(
    @Param("id") id: string,
    @CurrentUser() user: TokenPayload
  ) {
    await this.companies.ensureAccess(user, id);
    return this.companies.getCompany(id);
  }

  @Patch(":id/settings")
  async updateSettings(
    @Param("id") id: string,
    @Body() dto: UpdateCompanyDto,
    @CurrentUser() user: TokenPayload
  ) {
    await this.companies.ensureAccess(user, id);
    return this.companies.updateSettings(id, dto);
  }

  @Get(":id/wallets")
  async getWallets(
    @Param("id") id: string,
    @CurrentUser() user: TokenPayload
  ) {
    await this.companies.ensureAccess(user, id);
    return this.companies.getWallets(id);
  }

  @Post(":id/wallets")
  async createWallet(
    @Param("id") id: string,
    @Body() dto: CreateWalletDto,
    @CurrentUser() user: TokenPayload
  ) {
    await this.companies.ensureAccess(user, id);
    return this.companies.createWallet(id, dto);
  }

  @Patch(":companyId/wallets/:walletId")
  async updateWallet(
    @Param("walletId") walletId: string,
    @Body() dto: UpdateWalletDto,
    @CurrentUser() user: TokenPayload
  ) {
    await this.companies.ensureWalletAccess(user, walletId);
    return this.companies.updateWallet(walletId, dto);
  }

  @Get(":companyId/wallets/:walletId/stats")
  async getWalletStats(
    @Param("walletId") walletId: string,
    @CurrentUser() user: TokenPayload
  ) {
    await this.companies.ensureWalletAccess(user, walletId);
    return this.companies.getWalletStats(walletId);
  }
}
