import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';

type Constructor<T> = new (...args: any[]) => T;

function formatErrors(errors: ValidationError[]): string {
  return errors
    .map((e) => {
      if (e.constraints) return Object.values(e.constraints).join(', ');
      if (e.children?.length) return formatErrors(e.children);
      return 'Validation error';
    })
    .flat()
    .join('; ');
}

export function validateBody<T extends object>(DtoClass: Constructor<T>) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const instance = plainToInstance(DtoClass, req.body, {
      enableImplicitConversion: true,
      excludeExtraneousValues: false,
    });

    const errors = await validate(instance as object, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      return next(new AppError(400, formatErrors(errors)));
    }

    req.body = instance;
    next();
  };
}

export function validateQuery<T extends object>(DtoClass: Constructor<T>) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const instance = plainToInstance(DtoClass, req.query, {
      enableImplicitConversion: true,
    });

    const errors = await validate(instance as object, { whitelist: true });

    if (errors.length > 0) {
      return next(new AppError(400, formatErrors(errors)));
    }

    req.query = instance as unknown as Record<string, string>;
    next();
  };
}
