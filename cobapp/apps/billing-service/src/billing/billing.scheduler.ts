import { Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

@Injectable()
export class BillingScheduler {
  @Cron("0 8 * * *", { timeZone: "America/Sao_Paulo" })
  async runDailyBilling() {
    // Placeholder: would check overdue debts and trigger billing steps
    console.log("[Billing] Daily job ran at 08:00 BRT");
  }
}
