const env = import.meta.env;

// Defaults: real login, sample data for everything else.
export const MOCK_AUTH = env.VITE_MOCK_AUTH === 'true';
export const MOCK_DATA = env.VITE_MOCK_DATA !== 'false';
export const API_URL = (env.VITE_API_URL || '').replace(/\/$/, '');
