/**
 * Layer: Presentation (HTTP Common)
 */

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DomainError, Result } from '../../shared/kernel';

export function domainErrorToHttpException(error: DomainError): HttpException {
  const payload = {
    code: error.code,
    message: error.message,
  };

  switch (error.type) {
    case 'Validation':
      return new BadRequestException(payload);
    case 'NotFound':
      return new NotFoundException(payload);
    case 'Conflict':
      return new ConflictException(payload);
    case 'Unauthorized':
      return new UnauthorizedException(payload);
    case 'Forbidden':
      return new ForbiddenException(payload);
    case 'BusinessRule':
      return new UnprocessableEntityException(payload);
  }
}

export function unwrapResultOrThrow<T>(result: Result<T>): T {
  if (result.isFailure) {
    throw domainErrorToHttpException(result.error);
  }
  return result.value;
}
