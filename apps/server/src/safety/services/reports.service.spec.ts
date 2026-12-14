import { ReportsService } from './reports.service';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

describe('ReportsService API contract', () => {
  let service: ReportsService;
  let userApi: {
    get: jest.Mock;
    signedPost: jest.Mock;
  };

  const action = { reason: 'Reviewed by admin', operationId: 'op-123' };

  beforeEach(() => {
    userApi = {
      get: jest.fn(),
      signedPost: jest.fn().mockResolvedValue({ success: true }),
    };
    service = new ReportsService(userApi as unknown as UserApiClientService);
  });

  it('lists reports with or without a status filter', async () => {
    userApi.get.mockResolvedValue([]);

    await service.getReports('PENDING');
    await service.getReports();

    expect(userApi.get).toHaveBeenNthCalledWith(
      1, '/admin-api/safety/reports', { status: 'PENDING' },
    );
    expect(userApi.get).toHaveBeenNthCalledWith(
      2, '/admin-api/safety/reports', {},
    );
  });

  it('propagates upstream errors', async () => {
    const error = new Error('upstream unavailable');
    userApi.get.mockRejectedValue(error);
    await expect(service.getReports()).rejects.toBe(error);
  });

  it('signs report confirmation and rejection with the authenticated actor and body', async () => {
    await service.confirmReport(11, 7, action);
    await service.rejectReport(12, 7, action);

    expect(userApi.signedPost).toHaveBeenNthCalledWith(
      1, 7, '/admin-api/safety/reports/11/confirm', action,
    );
    expect(userApi.signedPost).toHaveBeenNthCalledWith(
      2, 7, '/admin-api/safety/reports/12/reject', action,
    );
  });

  it('signs report block creation with an explicit finite or indefinite end', async () => {
    const body = { ...action, endsAt: null };
    await service.blockUser(13, 7, body);

    expect(userApi.signedPost).toHaveBeenCalledWith(
      7, '/admin-api/safety/reports/13/block', body,
    );
  });

  it('signs block extension, indefinite conversion and revocation', async () => {
    const extension = { ...action, newEndsAt: '2030-01-01T00:00:00.000Z' };

    await service.extendBlock(21, 7, extension);
    await service.makeBlockIndefinite(21, 7, action);
    await service.revokeBlock(21, 7, action);

    expect(userApi.signedPost).toHaveBeenNthCalledWith(
      1, 7, '/admin-api/safety/reports/blocks/21/extend', extension,
    );
    expect(userApi.signedPost).toHaveBeenNthCalledWith(
      2, 7, '/admin-api/safety/reports/blocks/21/indefinite', action,
    );
    expect(userApi.signedPost).toHaveBeenNthCalledWith(
      3, 7, '/admin-api/safety/reports/blocks/21/revoke', action,
    );
  });
});
