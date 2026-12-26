import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: NestExpressApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Paste Service API')
    .setDescription(
      'Anonymous pastebin API: create, read, list and delete text pastes.',
    )
    .setVersion('1.0')
    .addTag('pastes', 'Text pastes')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, documentFactory);
}
