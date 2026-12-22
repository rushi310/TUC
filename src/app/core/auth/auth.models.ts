export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: 'learner' | 'admin';
  status: 'active' | 'disabled';
  createdAt: string;
}

export interface SessionResponse {
  user: PublicUser;
  accessToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

/** Error body the API sends for every failure: `{ error: { code, message, details?, requestId } }`. */
export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: { path: string; message: string }[] | string[];
    requestId?: string;
  };
}

export type AuthStatus = 'unknown' | 'anonymous' | 'authenticated';

export const API_BASE = '/api/v1';
export const CSRF_HEADER = 'x-tuc-csrf';
