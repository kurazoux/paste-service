import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { ShutdownService } from './lifecycle/shutdown.service.js';

@Module({
  controllers: [HealthController],
  providers: [ShutdownService],
})
export class HealthModule {}
