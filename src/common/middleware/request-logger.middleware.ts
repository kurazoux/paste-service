import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function requestLogger(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = Date.now();

  response.once('finish', () => {
    const duration = Date.now() - startedAt;
    const line = `${request.method} ${request.originalUrl} ${response.statusCode} ${duration}ms`;

    if (response.statusCode >= 500) {
      logger.error(line);
    } else if (response.statusCode >= 400) {
      logger.warn(line);
    } else {
      logger.log(line);
    }
  });

  next();
}
