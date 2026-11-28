import createClient from 'openapi-fetch';
import type { paths, components } from './schema.js';
export type { paths, components } from './schema.js';

export type ApiProblem = {
  status: number;
  title: string;
  detail: string;
  instance?: string;
  errors?: Record<string, string>;
};

export class DjuaApiError extends Error {
  constructor(public readonly problem: ApiProblem) {
    super(problem.detail);
    this.name = 'DjuaApiError';
  }
  get status() { return this.problem.status; }
  get fieldErrors() { return this.problem.errors ?? {}; }
}

export type ClientOptions = {
  /** API server origin, e.g. http://localhost:8081, without /api/v1 or /djua. */
  baseUrl: string;
  fetch?: typeof globalThis.fetch;
  /** Clear cached user data and return to login. No writes are automatically retried. */
  onUnauthorized?: () => void;
};

/** Token is kept in memory and read anew for every request; browser role/storage is never trusted. */
export function createDjuaClient(options: ClientOptions) {
  const origin = new URL(options.baseUrl);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password ||
      origin.search || origin.hash || (origin.pathname !== '/' && origin.pathname !== '')) {
    throw new Error('baseUrl must be an HTTP(S) server origin without a path or credentials');
  }
  let token: string | undefined;
  const api = createClient<paths>({ baseUrl: origin.origin, credentials: 'omit', fetch: options.fetch });
  api.use({
    onRequest({ request, schemaPath }) {
      if (schemaPath !== '/api/v1/auth/login' && !schemaPath.startsWith('/api/v1/public/') && token)
        request.headers.set('Authorization', `Bearer ${token}`);
      request.headers.set('Accept', 'application/json, application/problem+json');
      return request;
    },
    async onResponse({ request, response, schemaPath }) {
      if (response.ok) return response;
      const payload: unknown = await response.clone().json().catch(() => null);
      const problem: ApiProblem = {
        status: response.status,
        title: response.statusText || 'API request failed',
        detail: 'The request could not be completed',
      };
      if (payload && typeof payload === 'object') {
        if ('title' in payload && typeof payload.title === 'string') problem.title = payload.title;
        if ('detail' in payload && typeof payload.detail === 'string') problem.detail = payload.detail;
        if ('instance' in payload && typeof payload.instance === 'string') problem.instance = payload.instance;
        if ('errors' in payload && payload.errors && typeof payload.errors === 'object') {
          problem.errors = Object.fromEntries(Object.entries(payload.errors).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
        }
      }
      if (response.status === 401 && schemaPath !== '/api/v1/auth/login' &&
          token && request.headers.get('Authorization') === `Bearer ${token}`) {
        token = undefined;
        options.onUnauthorized?.();
      }
      throw new DjuaApiError(problem);
    },
  });
  return {
    api,
    async login(email: string, password: string) {
      token = undefined;
      const { data } = await api.POST('/api/v1/auth/login', { body: { email, password } });
      if (!data?.accessToken) throw new Error('Login response is missing accessToken');
      token = data.accessToken;
      return data;
    },
    logout() { token = undefined; },
  };
}

export type Workspace = components['schemas']['Bootstrap'];
export type QuoteRow = components['schemas']['QuoteRow'];
export type CommissioningRow = components['schemas']['CommissioningRow'];
export type InstallationRow = components['schemas']['InstallationRow'];
export type TicketRow = components['schemas']['TicketRow'];
