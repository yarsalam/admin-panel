import { UserApiClientService } from './user-api-client.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac } from 'node:crypto';
import { Readable } from 'node:stream';
import { of } from 'rxjs';

describe('UserApiClientService signed requests', () => {
  const secret = 'test-admin-actor-hmac-secret-at-least-32-bytes';
  const baseUrl = 'http://user-api.test';
  const apiKey = 'test-api-key';

  let service: UserApiClientService;
  let http: {
    get: jest.Mock;
    post: jest.Mock;
  };

  beforeEach(() => {
    http = {
      get: jest.fn(),
      post: jest.fn(),
    };

    const config = {
      getOrThrow: jest.fn((key: string) => {
        const values: Record<string, string> = {
          USER_API_BASE_URL: baseUrl,
          USER_API_KEY: apiKey,
          ADMIN_ACTOR_HMAC_SECRET: secret,
        };
        return values[key];
      }),
    };

    service = new UserApiClientService(
      http as unknown as HttpService,
      config as unknown as ConfigService,
    );
  });

  function verifySignature(
    headers: Record<string, string>,
    method: string,
    path: string,
    body: unknown = {},
  ) {
    const bodyHash = createHash('sha256')
      .update(JSON.stringify(body ?? {}), 'utf8')
      .digest('hex');

    const canonical = [
      headers['x-admin-actor-id'],
      headers['x-admin-timestamp'],
      headers['x-admin-nonce'],
      method,
      path,
      bodyHash,
    ].join('\n');

    return createHmac('sha256', secret)
      .update(canonical, 'utf8')
      .digest('hex');
  }

  it('creates a valid HMAC signature for signed GET and includes API key', async () => {
    http.get.mockReturnValue(of({ data: [{ id: 1 }] }));

    await expect(
      service.signedGet(17, '/admin-api/safety/image-moderation/flagged'),
    ).resolves.toEqual([{ id: 1 }]);

    const [url, options] = http.get.mock.calls[0];
    const headers = options.headers;

    expect(url).toBe(
      `${baseUrl}/admin-api/safety/image-moderation/flagged`,
    );
    expect(headers['x-api-key']).toBe(apiKey);
    expect(headers['x-admin-actor-id']).toBe('17');
    expect(headers['x-admin-timestamp']).toMatch(/^\d{10}$/);
    expect(headers['x-admin-nonce']).toMatch(/^[a-f0-9]{48}$/);
    expect(headers['x-admin-signature']).toMatch(/^[a-f0-9]{64}$/);
    expect(headers['x-admin-signature']).toBe(
      verifySignature(
        headers,
        'GET',
        '/admin-api/safety/image-moderation/flagged',
      ),
    );
  });

  it('signs POST using the exact serialized body', async () => {
    const body = { reason: 'policy violation' };
    http.post.mockReturnValue(of({ data: { success: true } }));

    await expect(
      service.signedPost(
        23,
        '/admin-api/safety/image-moderation/users/5/images/9/reject',
        body,
      ),
    ).resolves.toEqual({ success: true });

    const [url, sentBody, options] = http.post.mock.calls[0];
    const headers = options.headers;

    expect(url).toBe(
      `${baseUrl}/admin-api/safety/image-moderation/users/5/images/9/reject`,
    );
    expect(sentBody).toEqual(body);
    expect(headers['x-admin-signature']).toBe(
      verifySignature(
        headers,
        'POST',
        '/admin-api/safety/image-moderation/users/5/images/9/reject',
        body,
      ),
    );
  });

  it('rejects invalid actor IDs and non-local signed paths before HTTP calls', async () => {
    await expect(service.signedGet(0, '/safe')).rejects.toThrow(
      'A valid authenticated admin actor ID is required',
    );
    await expect(service.signedGet(-1, '/safe')).rejects.toThrow(
      'A valid authenticated admin actor ID is required',
    );
    await expect(service.signedGet(1.5, '/safe')).rejects.toThrow(
      'A valid authenticated admin actor ID is required',
    );
    await expect(service.signedGet(Number.MAX_SAFE_INTEGER + 1, '/safe'))
      .rejects.toThrow('A valid authenticated admin actor ID is required');

    await expect(service.signedGet(1, 'https://evil.test/path'))
      .rejects.toThrow('Signed API path must be an absolute local path');
    await expect(service.signedGet(1, '//evil.test/path'))
      .rejects.toThrow('Signed API path must be an absolute local path');

    expect(http.get).not.toHaveBeenCalled();
  });

  it('requests image previews as a stream with a signed GET', async () => {
    const stream = Readable.from(['image-data']);
    http.get.mockReturnValue(of({ data: stream }));

    await expect(
      service.signedGetStream(
        17,
        '/admin-api/safety/image-moderation/users/5/images/9/preview?size=400',
      ),
    ).resolves.toBe(stream);

    const [url, options] = http.get.mock.calls[0];

    expect(url).toBe(
      `${baseUrl}/admin-api/safety/image-moderation/users/5/images/9/preview?size=400`,
    );
    expect(options.responseType).toBe('stream');
    expect(options.headers['x-admin-signature']).toBe(
      verifySignature(
        options.headers,
        'GET',
        '/admin-api/safety/image-moderation/users/5/images/9/preview?size=400',
      ),
    );
  });

  it('rejects a short HMAC secret during construction', () => {
    const config = {
      getOrThrow: jest.fn((key: string) => ({
        USER_API_BASE_URL: baseUrl,
        USER_API_KEY: apiKey,
        ADMIN_ACTOR_HMAC_SECRET: 'too-short',
      })[key]),
    };

    expect(
      () =>
        new UserApiClientService(
          http as unknown as HttpService,
          config as unknown as ConfigService,
        ),
    ).toThrow('ADMIN_ACTOR_HMAC_SECRET must contain at least 32 bytes');
  });
});
