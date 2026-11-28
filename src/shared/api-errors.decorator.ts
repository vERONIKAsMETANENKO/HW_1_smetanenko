import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

type ErrorStatus = 400 | 401 | 403 | 404 | 409;

export function ApiErrors(
  errors: Partial<Record<ErrorStatus, string>>,
): MethodDecorator & ClassDecorator {
  const decorators = Object.entries(errors).map(([status, description]) =>
    ApiResponse({ status: Number(status), description }),
  );
  return applyDecorators(...decorators);
}
