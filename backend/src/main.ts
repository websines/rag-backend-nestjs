import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for frontend integration
  app.enableCors();

  // Global exception filter for consistent error responses
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Document RAG API')
    .setDescription('Document processing and retrieval API')
    .setVersion('1.0')
    .addTag('documents', 'Document upload and management')
    .addTag('rag', 'Retrieval-augmented generation queries')
    .addTag('extraction', 'Named entity and relation extraction')
    .addTag('health', 'Service health checks')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                   Document RAG Backend                    ║
╠═══════════════════════════════════════════════════════════╣
║  Server running at:     http://localhost:${port}             ║
║  Swagger docs at:       http://localhost:${port}/api         ║
║  Health check at:       http://localhost:${port}/health      ║
╚═══════════════════════════════════════════════════════════╝
  `);
}

bootstrap();
