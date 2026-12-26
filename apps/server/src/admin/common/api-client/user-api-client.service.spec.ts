import { describe, expect, it, jest } from '@jest/globals';
import { createHash, createHmac } from 'crypto';
import FormData from 'form-data';
import { of } from 'rxjs';
import { UserApiClientService } from './user-api-client.service';

describe('UserApiClientService Admin actor signing', () => {
  const secret = 'test-admin-actor-secret-with-more-than-32-characters';

  const createService = (actorSecret = secret) => {
    const httpService = {
      get: jest.fn(() => of({ data: { success: true }, headers: { 'content-type': 'image/webp' } })),
      post: jest.fn(() => of({ data: { success: true } })),
    };
    const configService = {
      getOrThrow: jest.fn((key: string) =>
        key === 'USER_API_BASE_URL' ? 'http://backend:5000' : 'internal-api-key',
      ),
      get: jest.fn(() => actorSecret),
    };
    return {
      service: new UserApiClientService(httpService as any, configService as any),
      httpService,
    };
  };

  it('signs the exact Admin request path, body hash and authenticated actor', async () => {
    const { service, httpService } = createService();
    const path = '/admin-api/safety/image-moderation/users/10/images/21/approve';

    await service.postAsAdmin(path, {}, 7);

    const [url, body, config] = httpService.post.mock.calls[0] as any[];
    expect(url).toBe(`http://backend:5000${path}`);
    expect(body).toEqual({});

    const headers = config.headers;
    const bodyHash = createHash('sha256').update('{}').digest('hex');
    const canonical = [
      '7',
      headers['x-admin-timestamp'],
      headers['x-admin-nonce'],
      'POST',
      path,
      bodyHash,
    ].join('\n');
    const expected = createHmac('sha256', secret)
      .update(canonical)
      .digest('hex');

    expect(headers['x-api-key']).toBe('internal-api-key');
    expect(headers['x-admin-actor-id']).toBe('7');
    expect(headers['x-admin-nonce']).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    expect(headers['x-admin-signature']).toBe(expected);
  });

  it('signs multipart requests using the empty parsed field-body hash', async () => {
    const { service, httpService } = createService();
    const form = new FormData();
    form.append('selfie', Buffer.from('image'), {
      filename: 'selfie.jpg',
      contentType: 'image/jpeg',
    });
    const path = '/admin-api/verification/12/re-verify';

    await service.postMultipartAsAdmin(path, form, 7);

    const [, sentForm, config] = httpService.post.mock.calls[0] as any[];
    expect(sentForm).toBe(form);
    const headers = config.headers;
    const canonical = [
      '7',
      headers['x-admin-timestamp'],
      headers['x-admin-nonce'],
      'POST',
      path,
      createHash('sha256').update('{}').digest('hex'),
    ].join('\n');
    expect(headers['x-admin-signature']).toBe(
      createHmac('sha256', secret).update(canonical).digest('hex'),
    );
    expect(headers['content-type']).toContain('multipart/form-data; boundary=');
  });

  it('fails closed when the shared actor secret is missing or too short', async () => {
    const { service, httpService } = createService('short-secret');
    await expect(
      service.getAsAdmin('/admin-api/safety/image-moderation/flagged', 7),
    ).rejects.toThrow('Admin actor signing is not configured');
    expect(httpService.get).not.toHaveBeenCalled();
  });
});
