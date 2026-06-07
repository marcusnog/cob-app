import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

if (process.env.DATABASE_URL_AI) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_AI;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = process.env.PORT ?? 3006;
  await app.listen(port);
  console.log(`AI Negotiation service running on http://localhost:${port}`);
}

bootstrap();
