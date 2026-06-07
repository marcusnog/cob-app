import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { resolve } from "path";
import { PrismaModule } from "@debtflow/database";
import { CompaniesModule } from "./companies/companies.module";
import { DebtorsModule } from "./debtors/debtors.module";
import { HealthController } from "./health/health.controller";
import { envValidationSchema } from "./config/env.validation";

const rootEnv = resolve(__dirname, "..", "..", "..", ".env");

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env", rootEnv],
      validationSchema: envValidationSchema,
      validationOptions: { abortEarly: false },
    }),
    PrismaModule,
    CompaniesModule,
    DebtorsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
