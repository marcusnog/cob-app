import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { resolve } from "path";
import { ScheduleModule } from "@nestjs/schedule";
import { PrismaModule } from "@debtflow/database";
import { BillingModule } from "./billing/billing.module";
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
    ScheduleModule.forRoot(),
    BillingModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
