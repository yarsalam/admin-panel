import { BadGatewayException } from '@nestjs/common';
import { RawDataCollector } from './raw-data.collector';
import { UserApiClientService } from 'src/admin/common/api-client/user-api-client.service';

describe('QA-05 ADM-005 — RawDataCollector safety snapshot validation', () => {
  const validSafetyMetrics = {
    reportsToday: 0,
    pendingModeration: 0,
    blockedToday: 0,
    fakeProfileCount: 0,
    verifiedAllCount: 0,
    highRiskCount: 0,
  };

  it('accepts a complete safety snapshot and preserves genuine zero values', async () => {
    const userApi = {
      get: jest.fn().mockResolvedValue({
        totalActiveUsers: 25,
        ...validSafetyMetrics,
        highRiskCount: 3,
      }),
    };

    const collector = new RawDataCollector(
      userApi as unknown as UserApiClientService,
    );

    const result = await collector.collect();

    expect(result.totalActiveUsers).toBe(25);
    expect(result.reportsToday).toBe(0);
    expect(result.pendingModeration).toBe(0);
    expect(result.highRiskCount).toBe(3);
    expect(userApi.get).toHaveBeenCalledWith(
      '/admin-api/intelligence/raw-snapshot',
    );
  });

  it('rejects a successful but incomplete safety snapshot', async () => {
    const userApi = {
      get: jest.fn().mockResolvedValue({
        totalActiveUsers: 25,
        reportsToday: 0,
        pendingModeration: 0,
        blockedToday: 0,
        fakeProfileCount: 0,
        verifiedAllCount: 0,
        // highRiskCount intentionally absent
      }),
    };

    const collector = new RawDataCollector(
      userApi as unknown as UserApiClientService,
    );

    await expect(collector.collect()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it.each([null, '0', -1, 1.5, Number.NaN])(
    'rejects invalid safety metric value: %s',
    async (invalidValue) => {
      const userApi = {
        get: jest.fn().mockResolvedValue({
          ...validSafetyMetrics,
          highRiskCount: invalidValue,
        }),
      };

      const collector = new RawDataCollector(
        userApi as unknown as UserApiClientService,
      );

      await expect(collector.collect()).rejects.toBeInstanceOf(
        BadGatewayException,
      );
    },
  );

  it('propagates an upstream request failure', async () => {
    const error = new Error('upstream unavailable');
    const userApi = {
      get: jest.fn().mockRejectedValue(error),
    };

    const collector = new RawDataCollector(
      userApi as unknown as UserApiClientService,
    );

    await expect(collector.collect()).rejects.toBe(error);
  });
});
