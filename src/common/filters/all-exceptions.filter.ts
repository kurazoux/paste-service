import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'Internal server error';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
        code = defaultCodeForStatus(status);

        if (status === HttpStatus.PAYLOAD_TOO_LARGE) {
          message = 'Request body is too large';
        } else if (
          status === HttpStatus.BAD_REQUEST &&
          isJsonParseError(exception)
        ) {
          message = 'Invalid JSON body';
        }
      } else if (typeof res === 'object' && res !== null) {
        const body = res as Record<string, unknown>;
        code =
          typeof body.code === 'string'
            ? body.code
            : defaultCodeForStatus(status);

        if (typeof body.message === 'string') {
          message = body.message;

          if (
            status === HttpStatus.BAD_REQUEST &&
            isJsonParseError(exception)
          ) {
            message = 'Invalid JSON body';
          }
        } else if (Array.isArray(body.message)) {
          code = 'VALIDATION_ERROR';
          message = 'Validation failed';
          details = body.message;
        }

        if (body.details !== undefined) {
          details = body.details;
        }
      }
    } else {
      const err =
        exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(
        `${request.method} ${request.url} -> 500: ${err.message}`,
        err.stack,
      );
    }

    const body: ApiErrorBody = {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    };

    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.status(status).json(body);
  }
}

function defaultCodeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHORIZED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT';
    case HttpStatus.GONE:
      return 'GONE';
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return 'UNPROCESSABLE_ENTITY';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'TOO_MANY_REQUESTS';
    case HttpStatus.PAYLOAD_TOO_LARGE:
      return 'PAYLOAD_TOO_LARGE';
    default:
      return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'ERROR';
  }
}

function isJsonParseError(exception: HttpException): boolean {
  const cause = exception.cause;
  return (
    typeof cause === 'object' &&
    cause !== null &&
    'type' in cause &&
    cause.type === 'entity.parse.failed'
  );
}
