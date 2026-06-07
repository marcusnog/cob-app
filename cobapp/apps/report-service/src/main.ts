import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

if (process.env.DATABASE_URL_REPORT) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_REPORT;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = process.env.PORT ?? 3007;
  await app.listen(port);
  console.log(`Report service running on http://localhost:${port}`);
}

bootstrap();
