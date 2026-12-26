import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestLogger } from './request-logger.middleware.js';

function createContext(method: string, url: string, statusCode: number) {
  let finishHandler: (() => void) | undefined;
  const request = { method, originalUrl: url } as Request;
  const response = {
    statusCode,
    once: (event: string, cb: () => void) => {
      if (event === 'finish') finishHandler = cb;
    },
  } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;

  return {
    request,
    response,
    next,
    finish: () => finishHandler?.(),
  };
}

describe('requestLogger', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs successful request with method, url, status and duration', () => {
    const log = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    const { request, response, next, finish } = createContext(
      'GET',
      '/api/pastes/abc',
      200,
    );

    requestLogger(request, response, next);
    finish();

    expect(next).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/api\/pastes\/abc 200 \d+ms$/),
    );
  });

  it('logs client errors as warnings', () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const { request, response, next, finish } = createContext(
      'GET',
      '/api/pastes/nope',
      404,
    );

    requestLogger(request, response, next);
    finish();

    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/api\/pastes\/nope 404 \d+ms$/),
    );
  });

  it('logs server errors as errors', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const { request, response, next, finish } = createContext(
      'POST',
      '/api/pastes',
      500,
    );

    requestLogger(request, response, next);
    finish();

    expect(error).toHaveBeenCalledWith(
      expect.stringMatching(/^POST \/api\/pastes 500 \d+ms$/),
    );
  });
});
