import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { resolve } from "path";
import { PrismaModule } from "@debtflow/database";
import { ImportModule } from "./import/import.module";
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
    ImportModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
