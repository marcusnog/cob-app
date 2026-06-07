import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { resolve } from "path";
import { PrismaModule } from "@debtflow/database";
import { NegotiationModule } from "./negotiation/negotiation.module";
import { WebhooksModule } from "./webhooks/webhooks.module";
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
    NegotiationModule,
    WebhooksModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
