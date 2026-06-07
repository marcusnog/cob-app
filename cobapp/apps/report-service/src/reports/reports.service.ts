import { Injectable } from "@nestjs/common";
import { PrismaService } from "@debtflow/database";

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardStats(companyId: string) {
    const [debtorsCount, debtsAgg] = await Promise.all([
      this.prisma.debtor.count({
        where: { companyId, status: { not: "INACTIVE" } },
      }),
      this.prisma.debt.aggregate({
        where: {
          debtor: { companyId },
          status: { in: ["OVERDUE", "NEGOTIATING"] },
        },
        _sum: { currentAmount: true },
        _count: true,
      }),
    ]);

    const totalPortfolio = Number(debtsAgg._sum.currentAmount ?? 0);
    const totalRecovered = 0;
    const recoveryRate = totalPortfolio > 0 ? (totalRecovered / totalPortfolio) * 100 : 0;

    return {
      totalPortfolio,
      totalRecovered,
      recoveryRate,
      totalDebtors: debtorsCount,
      activeNegotiations: 0,
      agreedThisMonth: 0,
      paidThisMonth: 0,
      aiResolutionRate: 0,
      overdueByRange: {
        "1-30": 0,
        "31-60": 0,
        "61-90": 0,
        "90+": 0,
      },
    };
  }
}
