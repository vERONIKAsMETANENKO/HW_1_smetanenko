import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

const readDotEnv = (): void => {
  try {
    process.loadEnvFile();
  } catch {
    return;
  }
};

const bootstrap = async (): Promise<void> => {
  readDotEnv();
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidUnknownValues: true,
      transform: true,
    }),
  );

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Кінотеатр API')
      .setDescription('Фільми, зали, розклад сеансів і бронювання місць')
      .setVersion('1')
      .addTag('films')
      .addTag('halls')
      .addTag('showings')
      .addTag('bookings')
      .build(),
  );
  SwaggerModule.setup('docs', app, document);

  const port = parseInt(process.env.PORT ?? '3000', 10);
  await app.listen(port);
  console.info(`Cinema API → http://localhost:${port} (docs: /docs)`);
};

void bootstrap();
