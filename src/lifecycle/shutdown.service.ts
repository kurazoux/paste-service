import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';

@Injectable()
export class ShutdownService implements OnApplicationShutdown {
  private readonly logger = new Logger(ShutdownService.name);

  onApplicationShutdown(signal?: string): void {
    this.logger.log(`Graceful shutdown (signal: ${signal ?? 'unknown'})`);
  }
}
