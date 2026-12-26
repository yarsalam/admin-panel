import { UsersService } from './users.service';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

describe('UsersService AI and verification proxy contracts', () => {
  let service: UsersService;
  let userApi: {
    get: jest.Mock;
    post: jest.Mock;
    postMultipartAsAdmin: jest.Mock;
  };

  beforeEach(() => {
    userApi = {
      get: jest.fn(),
      post: jest.fn(),
      postMultipartAsAdmin: jest.fn(),
    };
    service = new UsersService(userApi as unknown as UserApiClientService);
  });

  it('uses the backend user AI advice route', async () => {
    const advice = { tips: [], personality_summary: 'No major issues' };
    userApi.get.mockResolvedValue(advice);

    await expect(service.getAiAssistantAdvice(7)).resolves.toEqual(advice);
    expect(userApi.get).toHaveBeenCalledWith(
      '/admin-api/safety/users/7/ai-advice',
    );
  });

  it('propagates upstream AI advice failures', async () => {
    const error = new Error('AI advice unavailable');
    userApi.get.mockRejectedValue(error);

    await expect(service.getAiAssistantAdvice(7)).rejects.toBe(error);
  });

  it('propagates user image list failures instead of returning an empty collection', async () => {
    const error = new Error('images unavailable');
    userApi.get.mockRejectedValue(error);

    await expect(service.getImages(7)).rejects.toBe(error);
    expect(userApi.get).toHaveBeenCalledWith('/admin-api/safety/users/7/images');
  });

  it('propagates profile read failures', async () => {
    const error = new Error('profile unavailable');
    userApi.get.mockRejectedValue(error);

    await expect(service.getProfile(7)).rejects.toBe(error);
  });

  it('propagates user re-analysis failures', async () => {
    const error = new Error('re-analysis unavailable');
    userApi.post.mockRejectedValue(error);

    await expect(service.reAnalyzeUser(7, 'bio', [])).rejects.toBe(error);
  });

  it('signs face re-verification with the authenticated Admin actor', async () => {
    const error = new Error('verification service unavailable');
    userApi.postMultipartAsAdmin.mockRejectedValue(error);

    await expect(
      service.verifyFace(7, Buffer.from('selfie'), 11),
    ).rejects.toBe(error);
    expect(userApi.postMultipartAsAdmin).toHaveBeenCalledWith(
      '/admin-api/verification/7/re-verify',
      expect.any(Object),
      11,
    );
  });

  it('reads face verification status from the Backend API', async () => {
    const status = { verified: false, consentRecorded: true };
    userApi.get.mockResolvedValue(status);

    await expect(service.getVerificationStatus(7)).resolves.toEqual(status);
    expect(userApi.get).toHaveBeenCalledWith(
      '/admin-api/verification/7/status',
    );
  });
});
