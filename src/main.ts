import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { useContainer } from 'class-validator';

async function bootstrap() {
  process.title = 'pos-system';

  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);

  const port = configService.get<number>('app.port', 3000);
  const env = configService.get<string>('app.env', 'development');
  const appName = configService.get<string>('app.name', 'POS System');
  const appUrl = configService.get<string>('app.url');

  // Global prefix
  app.setGlobalPrefix('api');

  // Validation (safe)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Enable DI for class-validator
  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  await app.listen(port);

  logger.log(`${appName} running on port ${port} (${env})`);
  logger.log(`Server URL: ${appUrl}`);
}

bootstrap();

// import { NestFactory } from '@nestjs/core';
// import { AppModule } from './app.module';
// import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
// import { ConfigService } from '@nestjs/config';
// import helmet from 'helmet';
// import compression from 'compression';
// import cookieParser from 'cookie-parser';
// import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

// async function bootstrap() {
//   // Set process title
//   process.title = 'pos-system';

//   const logger = new Logger('Bootstrap');

//   try {
//     // Create app
//     const app = await NestFactory.create(AppModule, {
//       logger: ['error', 'warn', 'log', 'debug', 'verbose'], // Customize as needed
//       bufferLogs: true, // Buffer logs until logger is attached
//       cors: true, // Or configure specific CORS options
//     });

//     // Get config service
//     const configService = app.get(ConfigService);

//     // Get port from config
//     const port = configService.get<number>('app.port', 6000);
//     const appName = configService.get<string>('app.name');
//     const env = configService.get<'development' | 'production'>('app.env');
//     const appUrl = configService.get<string>('app.url');

//     // Security middleware
//     app.use(helmet());
//     app.use(compression());
//     app.use(cookieParser());

//     // Global prefix for all routes (optional)
//     app.setGlobalPrefix('api');

//     // API versioning
//     app.enableVersioning({
//       type: VersioningType.URI,
//       defaultVersion: '1',
//     });

//     // Global validation pipe
//     app.useGlobalPipes(
//       new ValidationPipe({
//         whitelist: true, // Strip properties not in DTO
//         forbidNonWhitelisted: true, // Throw error if extra properties
//         transform: true, // Transform payload to DTO instance
//         transformOptions: {
//           enableImplicitConversion: true,
//         },
//       }),
//     );

//     // Enable shutdown hooks
//     app.enableShutdownHooks();

//     // Swagger/OpenAPI documentation (development only)
//     if (env !== 'production') {
//       const config = new DocumentBuilder()
//         .setTitle('Your API')
//         .setDescription('API description')
//         .setVersion('1.0')
//         .addBearerAuth()
//         .build();
//       const document = SwaggerModule.createDocument(app, config);
//       SwaggerModule.setup('api/docs', app, document);
//     }

//     // Start listening
//     await app.listen(port);

//     logger.log(`${appName} is running in ${env} mode on ${appUrl}`);
//     logger.log(`Environment: ${env}`);

//     if (env !== 'production') {
//       logger.log(`Swagger: ${await app.getUrl()}/api/docs`);
//     }

//     // Handle graceful shutdown
//     process.on('SIGTERM', async () => {
//       logger.log('SIGTERM received. Starting graceful shutdown...');
//       await app.close();
//       process.exit(0);
//     });

//     process.on('SIGINT', async () => {
//       logger.log('SIGINT received. Starting graceful shutdown...');
//       await app.close();
//       process.exit(0);
//     });
//   } catch (error) {
//     logger.error('Failed to start application', error.stack);
//     process.exit(1);
//   }
// }

// bootstrap();
