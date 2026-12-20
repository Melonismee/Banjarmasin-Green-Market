import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ValidationErrors } from './app-error';

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export function buildPaginationMeta(page: number, perPage: number, total: number): PaginationMeta {
  const safePerPage = Math.max(1, perPage);
  const safeTotal = Math.max(0, total);
  return {
    current_page: Math.max(1, page),
    per_page: safePerPage,
    total: safeTotal,
    last_page: Math.max(1, Math.ceil(safeTotal / safePerPage)),
  };
}

export function okResponse<T>(
  c: Context,
  data: T,
  message = 'Permintaan berhasil diproses.',
  status: ContentfulStatusCode = 200
) {
  return c.json(
    {
      success: true,
      message,
      data,
    },
    status
  );
}

export function createdResponse<T>(c: Context, data: T, message = 'Data berhasil dibuat.') {
  return okResponse(c, data, message, 201);
}

export function paginatedResponse<T>(
  c: Context,
  data: T[],
  meta: PaginationMeta,
  message = 'Daftar data berhasil diambil.'
) {
  return c.json(
    {
      success: true,
      message,
      data,
      meta,
    },
    200
  );
}

export function errorResponse(
  c: Context,
  message: string,
  status: ContentfulStatusCode = 500,
  errors?: ValidationErrors
) {
  return c.json(
    {
      success: false,
      message,
      ...(errors && Object.keys(errors).length > 0 ? { errors } : {}),
    },
    status
  );
}
