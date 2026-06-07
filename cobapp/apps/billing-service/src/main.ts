import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";

if (process.env.DATABASE_URL_BILLING) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_BILLING;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })
  );
  app.enableCors();
  const port = process.env.PORT ?? 3005;
  await app.listen(port);
  console.log(`Billing service running on http://localhost:${port}`);
}

bootstrap();
