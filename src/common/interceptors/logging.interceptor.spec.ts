import { Logger } from '@nestjs/common';
import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoggingInterceptor } from './logging.interceptor.js';

function createContext(method: string, url: string, statusCode: number) {
  let finishHandler: (() => void) | undefined;
  const request = { method, originalUrl: url };
  const response = {
    statusCode,
    once: (event: string, cb: () => void) => {
      if (event === 'finish') finishHandler = cb;
    },
  };
  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;

  return {
    context,
    finish: () => finishHandler?.(),
  };
}

describe('LoggingInterceptor', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs successful request with method, url, status and duration', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    const { context, finish } = createContext('GET', '/api/pastes/abc', 200);
    const next: CallHandler<void> = { handle: () => of(undefined) };

    await lastValueFrom(new LoggingInterceptor().intercept(context, next));
    finish();

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/api\/pastes\/abc 200 \d+ms$/),
    );
  });

  it('logs client errors as warnings', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const { context, finish } = createContext('GET', '/api/pastes/nope', 404);
    const next: CallHandler<void> = { handle: () => of(undefined) };

    await lastValueFrom(new LoggingInterceptor().intercept(context, next));
    finish();

    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/api\/pastes\/nope 404 \d+ms$/),
    );
  });

  it('logs server errors as errors', async () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const { context, finish } = createContext('POST', '/api/pastes', 500);
    const next: CallHandler<void> = { handle: () => of(undefined) };

    await lastValueFrom(new LoggingInterceptor().intercept(context, next));
    finish();

    expect(error).toHaveBeenCalledWith(
      expect.stringMatching(/^POST \/api\/pastes 500 \d+ms$/),
    );
  });
});
