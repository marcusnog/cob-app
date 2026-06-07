import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@debtflow/database";
import type { TokenPayload } from "@debtflow/shared-types";

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureWalletAccess(user: TokenPayload, walletId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet) throw new NotFoundException("Wallet not found");
    if (user.role !== "SUPER_ADMIN" && wallet.companyId !== user.tenantId) {
      throw new ForbiddenException("Access denied");
    }
    return wallet;
  }

  async getBillingRule(walletId: string, user: TokenPayload) {
    await this.ensureWalletAccess(user, walletId);
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    return wallet?.billingRule ?? { steps: [] };
  }

  async createBillingRule(
    body: { walletId: string; name: string; steps: unknown[] },
    user: TokenPayload
  ) {
    await this.ensureWalletAccess(user, body.walletId);
    await this.prisma.wallet.update({
      where: { id: body.walletId },
      data: {
        billingRule: {
          name: body.name,
          steps: body.steps ?? [],
        } as object,
      },
    });
    return this.getBillingRule(body.walletId, user);
  }

  async manualTrigger(debtId: string, user: TokenPayload) {
    const debt = await this.prisma.debt.findUnique({
      where: { id: debtId },
      include: { debtor: true },
    });
    if (!debt) throw new NotFoundException("Debt not found");
    await this.ensureWalletAccess(user, debt.debtor.walletId);
    // Placeholder: would publish billing.step.triggered event
    return { status: "triggered", debtId };
  }

  async getHistory(debtorId: string, user: TokenPayload) {
    const debtor = await this.prisma.debtor.findUnique({
      where: { id: debtorId },
    });
    if (!debtor) throw new NotFoundException("Debtor not found");
    await this.ensureWalletAccess(user, debtor.walletId);
    return { items: [] };
  }
}
