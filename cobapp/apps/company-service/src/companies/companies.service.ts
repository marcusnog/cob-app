import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@debtflow/database";
import type { TokenPayload } from "@debtflow/shared-types";
import type { AIConfig } from "@debtflow/shared-types";
import {
  CreateWalletDto,
  UpdateWalletDto,
  UpdateCompanyDto,
} from "./dto/company.dto";

const defaultAiConfig: AIConfig = {
  maxDiscountPercent: 20,
  maxInstallments: 12,
  tone: "EMPATHETIC",
  escalateAfterAttempts: 3,
  allowedChannels: ["EMAIL", "SMS", "WHATSAPP"],
};

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureAccess(user: TokenPayload, companyId: string) {
    if (user.role === "SUPER_ADMIN") return;
    if (user.tenantId !== companyId) {
      throw new ForbiddenException("Access denied to this company");
    }
  }

  async ensureWalletAccess(user: TokenPayload, walletId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet) throw new NotFoundException("Wallet not found");
    await this.ensureAccess(user, wallet.companyId);
  }

  async getCompany(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id },
    });
    if (!company) throw new NotFoundException("Company not found");
    return {
      id: company.id,
      name: company.name,
      cnpj: company.cnpj,
      plan: company.plan,
      settings: company.settings,
      isActive: company.isActive,
      createdAt: company.createdAt,
    };
  }

  async updateSettings(id: string, dto: UpdateCompanyDto) {
    await this.prisma.company.update({
      where: { id },
      data: { settings: (dto.settings ?? undefined) as object },
    });
    return this.getCompany(id);
  }

  async getWallets(companyId: string) {
    const wallets = await this.prisma.wallet.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
    });
    return wallets.map((w) => ({
      id: w.id,
      companyId: w.companyId,
      name: w.name,
      description: w.description,
      aiConfig: w.aiConfig as unknown as AIConfig,
      billingRule: w.billingRule,
      status: w.status,
      createdAt: w.createdAt,
    }));
  }

  async createWallet(companyId: string, dto: CreateWalletDto) {
    const wallet = await this.prisma.wallet.create({
      data: {
        companyId,
        name: dto.name,
        description: dto.description ?? "",
        aiConfig: (dto.aiConfig ?? defaultAiConfig) as object,
        billingRule: (dto.billingRule ?? {}) as object,
      },
    });
    return {
      id: wallet.id,
      companyId: wallet.companyId,
      name: wallet.name,
      description: wallet.description,
      aiConfig: wallet.aiConfig,
      billingRule: wallet.billingRule,
      status: wallet.status,
      createdAt: wallet.createdAt,
    };
  }

  async updateWallet(id: string, dto: UpdateWalletDto) {
    const wallet = await this.prisma.wallet.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        aiConfig: dto.aiConfig as object,
        billingRule: dto.billingRule as object,
        status: dto.status,
      },
    });
    return {
      id: wallet.id,
      companyId: wallet.companyId,
      name: wallet.name,
      description: wallet.description,
      aiConfig: wallet.aiConfig,
      billingRule: wallet.billingRule,
      status: wallet.status,
      updatedAt: wallet.updatedAt,
    };
  }

  async getWalletStats(walletId: string) {
    const [debtorsCount, debtsAgg] = await Promise.all([
      this.prisma.debtor.count({ where: { walletId } }),
      this.prisma.debt.aggregate({
        where: {
          debtor: { walletId },
          status: { in: ["OVERDUE", "NEGOTIATING"] },
        },
        _sum: { currentAmount: true },
      }),
    ]);
    const totalPortfolio = Number(debtsAgg._sum.currentAmount ?? 0);
    return {
      totalDebtors: debtorsCount,
      totalPortfolio,
      recoveredAmount: 0,
      recoveryRate: 0,
    };
  }
}
