import type { z } from 'zod';
import { ValidationError, type ValidationErrors } from './app-error';

export function formatZodErrors(error: z.ZodError): ValidationErrors {
  const grouped: ValidationErrors = {};

  for (const issue of error.issues) {
    const field = issue.path.length > 0 ? issue.path.join('.') : 'input';
    if (!grouped[field]) {
      grouped[field] = [];
    }
    grouped[field].push(translateZodMessage(issue));
  }

  return grouped;
}

function translateZodMessage(issue: z.ZodIssue): string {
  const msg = issue.message;
  // Jika developer sudah menulis pesan kustom Bahasa Indonesia, pertahankan apa adanya.
  if (
    msg &&
    !msg.startsWith('Invalid ') &&
    !msg.startsWith('Too small') &&
    !msg.startsWith('Too big') &&
    msg !== 'Required'
  ) {
    return msg;
  }

  if (issue.code === 'too_small') {
    const min = 'minimum' in issue ? issue.minimum : undefined;
    return min !== undefined
      ? `Nilai terlalu pendek atau kurang dari batas minimal (${min}).`
      : 'Bagian ini wajib diisi.';
  }

  if (issue.code === 'too_big') {
    const max = 'maximum' in issue ? issue.maximum : undefined;
    return max !== undefined
      ? `Nilai melebihi batas maksimal (${max}).`
      : 'Nilai melebihi batas yang diizinkan.';
  }

  if (msg === 'Required' || msg.includes('received undefined')) {
    return 'Bagian ini wajib diisi.';
  }

  if (msg.toLowerCase().includes('email')) {
    return 'Format email tidak valid.';
  }

  return 'Format isian tidak valid. Periksa kembali data Anda.';
}

export function parseWithIndonesianErrors<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown,
  message = 'Data yang dikirim belum lengkap atau tidak valid.'
): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(formatZodErrors(result.error), message);
  }
  return result.data;
}
