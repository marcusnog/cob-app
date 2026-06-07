import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@debtflow/database";
import type { TokenPayload } from "@debtflow/shared-types";

@Injectable()
export class DebtorsService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureAccess(user: TokenPayload, companyId: string) {
    if (user.role === "SUPER_ADMIN") return;
    if (user.tenantId !== companyId) {
      throw new ForbiddenException("Access denied");
    }
  }

  async list(
    user: TokenPayload,
    filters: { walletId?: string; status?: string; search?: string },
    pagination: { page: number; limit: number }
  ) {
    const { walletId, status, search } = filters;
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { companyId: user.tenantId };
    if (walletId) where.walletId = walletId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { cpfCnpj: { contains: search } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const [debtors, total] = await Promise.all([
      this.prisma.debtor.findMany({
        where,
        skip,
        take: limit,
        include: {
          debts: { where: { status: { in: ["OVERDUE", "NEGOTIATING"] } } },
        },
        orderBy: { updatedAt: "desc" },
      }),
      this.prisma.debtor.count({ where }),
    ]);

    return {
      data: debtors.map((d) => ({
        id: d.id,
        name: d.name,
        cpfCnpj: d.cpfCnpj,
        email: d.email,
        phone: d.phone,
        status: d.status,
        totalDebt: d.debts.reduce((s, x) => s + Number(x.currentAmount), 0),
      })),
      total,
      page,
      limit,
    };
  }

  async getOne(id: string, user: TokenPayload) {
    const debtor = await this.prisma.debtor.findUnique({
      where: { id },
      include: { debts: true, wallet: true },
    });
    if (!debtor) throw new NotFoundException("Debtor not found");
    await this.ensureAccess(user, debtor.companyId);
    return debtor;
  }
}
