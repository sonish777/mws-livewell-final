import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: (origin, cb) => cb(null, true), // allow all in dev; tighten later
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false, // you're using Bearer tokens, not cookies
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip any extra properties
      forbidNonWhitelisted: true, // throw error if extra props exist
      transform: true, // converts plain objects to DTO instances
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('LiveWell API')
    .setDescription('API documentation for the LiveWell mobile app')
    .setVersion('1.0')
    .addTag('mobile')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  await app.listen(process.env.PORT ?? 8888);
}
bootstrap();
