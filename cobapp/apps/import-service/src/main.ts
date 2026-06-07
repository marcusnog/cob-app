import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";

if (process.env.DATABASE_URL_IMPORT) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_IMPORT;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })
  );
  app.enableCors();
  const port = process.env.PORT ?? 3003;
  await app.listen(port);
  console.log(`Import service running on http://localhost:${port}`);
}

bootstrap();
