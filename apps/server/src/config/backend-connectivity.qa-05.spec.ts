import databaseConfig from './database.config';
import { UserApiClientService } from '../admin/common/api-client/user-api-client.service';
import { of, throwError } from 'rxjs';

describe('QA-05 ADM-009 Backend connectivity configuration', () => {
  const envKeys = [
    'NODE_ENV', 'DB_HOST', 'DB_PORT', 'DB_USER',
    'DB_PASS', 'DB_NAME', 'DB_SYNC', 'DB_LOGGING',
  ];
  let originalEnv: Record<string, string | undefined>;

  beforeEach(() => {
    originalEnv = {};
    for (const key of envKeys) originalEnv[key] = process.env[key];
    for (const key of envKeys) delete process.env[key];
  });

  afterEach(() => {
    for (const key of envKeys) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key]!;
    }
  });

  it('rejects missing required database settings in production', () => {
    process.env.NODE_ENV = 'production';

    expect(() => databaseConfig()).toThrow(
      'Missing required production database settings',
    );
  });

  it('uses configured database connection values in production', () => {
    Object.assign(process.env, {
      NODE_ENV: 'production',
      DB_HOST: 'mysql.internal',
      DB_PORT: '3307',
      DB_USER: 'admin_app',
      DB_PASS: 'test-secret',
      DB_NAME: 'admin_test',
    });

    const config = databaseConfig() as any;

    expect(config).toMatchObject({
      type: 'mysql',
      host: 'mysql.internal',
      port: 3307,
      username: 'admin_app',
      password: 'test-secret',
      database: 'admin_test',
      synchronize: false,
    });
  });

  it('exposes insecure development database defaults when variables are absent', () => {
    process.env.NODE_ENV = 'development';

    const config = databaseConfig() as any;

    expect(config).toMatchObject({
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'admin123',
      database: 'admin_yarsalam',
    });
  });

  it('sends backend GET requests with configured URL, params and API key', async () => {
    const response = { data: { ok: true } };
    const http = { get: jest.fn().mockReturnValue(of(response)) };
    const config = {
      getOrThrow: jest.fn((key: string) =>
        key === 'USER_API_BASE_URL'
          ? 'http://backend.test'
          : 'test-api-key',
      ),
    };

    const client = new UserApiClientService(http as any, config as any);
    const result = await client.get('/admin-api/health', { probe: true });

    expect(result).toBe(response.data);
    expect(http.get).toHaveBeenCalledWith(
      'http://backend.test/admin-api/health',
      {
        params: { probe: true },
        headers: { 'x-api-key': 'test-api-key' },
      },
    );
  });

  it('propagates backend transport errors to the caller', async () => {
    const error = new Error('backend unavailable');
    const http = { get: jest.fn().mockReturnValue(throwError(() => error)) };
    const config = {
      getOrThrow: jest.fn((key: string) =>
        key === 'USER_API_BASE_URL'
          ? 'http://backend.test'
          : 'test-api-key',
      ),
    };

    const client = new UserApiClientService(http as any, config as any);

    await expect(client.get('/admin-api/health')).rejects.toBe(error);
  });
});
