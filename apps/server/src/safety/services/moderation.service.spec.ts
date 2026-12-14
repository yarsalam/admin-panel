import { ModerationService } from './moderation.service';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

describe('ModerationService read contract', () => {
  let service: ModerationService;
  let userApi: {
    get: jest.Mock;
    post: jest.Mock;
    signedGet: jest.Mock;
  };

  beforeEach(() => {
    userApi = {
      get: jest.fn(),
      post: jest.fn(),
      signedGet: jest.fn(),
    };

    service = new ModerationService(
      {} as any,
      { get: jest.fn().mockReturnValue('http://ai-moderation') } as any,
      userApi as unknown as UserApiClientService,
    );
  });

  it('uses the signed backend image-moderation route with the authenticated actor', async () => {
    userApi.signedGet.mockResolvedValue([]);
    await expect(service.getFlaggedImages(17)).resolves.toEqual([]);

    expect(userApi.signedGet).toHaveBeenCalledWith(
      17,
      '/admin-api/safety/image-moderation/flagged',
    );
    expect(userApi.get).not.toHaveBeenCalled();
  });

  it('propagates signed flagged-images failures instead of returning an empty list', async () => {
    const error = new Error('backend unavailable');
    userApi.signedGet.mockRejectedValue(error);

    await expect(service.getFlaggedImages(17)).rejects.toBe(error);
  });

  it('uses the backend flagged-messages route', async () => {
    userApi.get.mockResolvedValue([]);
    await expect(service.getFlaggedMessages()).resolves.toEqual([]);

    expect(userApi.get).toHaveBeenCalledWith(
      '/admin-api/safety/moderation/flagged-messages',
    );
  });

  it('propagates flagged-messages failures instead of returning an empty list', async () => {
    const error = new Error('backend unavailable');
    userApi.get.mockRejectedValue(error);

    await expect(service.getFlaggedMessages()).rejects.toBe(error);
  });
});
