export type ValidationErrors = Record<string, string[]>;

export class AppError extends Error {
  public readonly status: number;
  public readonly errors?: ValidationErrors;

  constructor(message: string, status = 500, errors?: ValidationErrors) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.errors = errors;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Sesi Anda telah berakhir atau Anda belum masuk. Silakan masuk terlebih dahulu.') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Anda tidak memiliki izin untuk mengakses tindakan ini.') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Data yang Anda cari tidak ditemukan.') {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Tindakan tidak dapat diproses karena konflik status atau data sudah ada.') {
    super(message, 409);
  }
}

export class ValidationError extends AppError {
  constructor(
    errors: ValidationErrors,
    message = 'Data yang dikirim belum lengkap atau tidak valid.'
  ) {
    super(message, 422, errors);
  }
}
