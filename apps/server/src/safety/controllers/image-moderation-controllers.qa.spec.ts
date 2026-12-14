import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Readable } from 'node:stream';

import { UserDetailController } from './user-detail.controller';
import { ModerationController } from './moderation.controller';

describe('Image moderation controller security contract', () => {
  const actor = { user: { id: 17, permissions: ['moderate_images'] } };

  let userDetailService: {
    getImages: jest.Mock;
    getImagePreview: jest.Mock;
    approveImage: jest.Mock;
    rejectImage: jest.Mock;
  };

  let moderationService: {
    getFlaggedImages: jest.Mock;
    getFlaggedMessages: jest.Mock;
    approveContent: jest.Mock;
    rejectContent: jest.Mock;
  };

  let userDetail: UserDetailController;
  let moderation: ModerationController;

  beforeEach(() => {
    userDetailService = {
      getImages: jest.fn().mockResolvedValue([]),
      getImagePreview: jest.fn(),
      approveImage: jest.fn().mockResolvedValue({ success: true }),
      rejectImage: jest.fn().mockResolvedValue({ success: true }),
    };

    moderationService = {
      getFlaggedImages: jest.fn().mockResolvedValue([]),
      getFlaggedMessages: jest.fn().mockResolvedValue([]),
      approveContent: jest.fn(),
      rejectContent: jest.fn(),
    };

    userDetail = new UserDetailController(userDetailService as any);
    moderation = new ModerationController(moderationService as any);
  });

  function requiredPermissions(
    controller: any,
    method: string,
  ): string[] | undefined {
    return Reflect.getMetadata(
      'permissions',
      controller.prototype[method],
    );
  }

  it('requires moderate_images on all four user image routes', () => {
    for (const method of [
      'getImages',
      'previewImage',
      'approveImage',
      'rejectImage',
    ]) {
      expect(requiredPermissions(UserDetailController, method))
        .toEqual(['moderate_images']);
    }
  });

  it('requires moderate_images on the flagged image listing route', () => {
    expect(requiredPermissions(ModerationController, 'getFlaggedImages'))
      .toEqual(['moderate_images']);
  });

  it('derives image listing actor from the authenticated request', async () => {
    await userDetail.getImages(5, actor as any);

    expect(userDetailService.getImages).toHaveBeenCalledWith(5, 17);
  });

  it('rejects image listing when authenticated actor ID is missing or invalid', () => {
    expect(() => userDetail.getImages(5, { user: {} } as any))
      .toThrow(UnauthorizedException);

    expect(() => userDetail.getImages(5, { user: { id: 0 } } as any))
      .toThrow(UnauthorizedException);

    expect(userDetailService.getImages).not.toHaveBeenCalled();
  });

  it('allows only the documented preview sizes and streams the image', async () => {
    const stream = Readable.from(['image-data']);
    userDetailService.getImagePreview.mockResolvedValue(stream);

    for (const size of ['100', '400', '800']) {
      const result = await userDetail.previewImage(5, 9, size, actor as any);
      expect(result).toBeDefined();
    }

    expect(userDetailService.getImagePreview).toHaveBeenNthCalledWith(
      1, 5, 9, '100', 17,
    );
    expect(userDetailService.getImagePreview).toHaveBeenNthCalledWith(
      2, 5, 9, '400', 17,
    );
    expect(userDetailService.getImagePreview).toHaveBeenNthCalledWith(
      3, 5, 9, '800', 17,
    );

    await expect(
      userDetail.previewImage(5, 9, '1200', actor as any),
    ).rejects.toThrow(BadRequestException);

    expect(userDetailService.getImagePreview).toHaveBeenCalledTimes(3);
  });

  it('requires a non-empty rejection reason and passes the JWT actor', async () => {
    expect(() =>
      userDetail.rejectImage(5, 9, { reason: '   ' }, actor as any),
    ).toThrow(BadRequestException);

    expect(userDetailService.rejectImage).not.toHaveBeenCalled();

    await userDetail.rejectImage(
      5,
      9,
      { reason: '  policy violation  ' },
      actor as any,
    );

    expect(userDetailService.rejectImage).toHaveBeenCalledWith(
      5,
      9,
      'policy violation',
      17,
    );
  });

  it('passes the authenticated actor to image approval', async () => {
    await userDetail.approveImage(5, 9, actor as any);

    expect(userDetailService.approveImage).toHaveBeenCalledWith(5, 9, 17);
  });

  it('uses the JWT actor for flagged image listing', async () => {
    await moderation.getFlaggedImages(actor as any);

    expect(moderationService.getFlaggedImages).toHaveBeenCalledWith(17);
  });

  it('rejects image operations through the legacy generic moderation routes', () => {
    expect(() => moderation.approve('image', 9))
      .toThrow(BadRequestException);

    expect(() => moderation.reject('image', 9))
      .toThrow(BadRequestException);

    expect(moderationService.approveContent).not.toHaveBeenCalled();
    expect(moderationService.rejectContent).not.toHaveBeenCalled();
  });

  it('keeps the legacy generic moderation routes restricted to messages', async () => {
    moderationService.approveContent.mockResolvedValue({ success: true });
    moderationService.rejectContent.mockResolvedValue({ success: true });

    await moderation.approve('message', 12);
    await moderation.reject('message', 13);

    expect(moderationService.approveContent).toHaveBeenCalledWith('message', 12);
    expect(moderationService.rejectContent).toHaveBeenCalledWith('message', 13);
  });
});
