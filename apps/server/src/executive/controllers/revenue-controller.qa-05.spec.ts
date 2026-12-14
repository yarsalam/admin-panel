import { GUARDS_METADATA } from '@nestjs/common/constants';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { RevenueAccessGuard } from '../guards/revenue-access.guard';
import { ExecutiveModule } from '../executive.module';
import { RevenueController } from './revenue.controller';

describe('QA-05 ADM-006 Revenue access', () => {
  let api: { get: jest.Mock };
  let controller: RevenueController;

  beforeEach(() => {
    api = { get: jest.fn() };
    controller = new RevenueController(api as any);
  });

  const context = (user: unknown) => ({
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  });

  it('requires JWT and the dedicated revenue permission guard', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, RevenueController) || [];
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(RevenueAccessGuard);
  });

  it('registers RevenueAccessGuard in ExecutiveModule', () => {
    const providers =
      Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ExecutiveModule) || [];
    expect(providers).toContain(RevenueAccessGuard);
  });

  it('allows a user with both page permissions', () => {
    const guard = new RevenueAccessGuard();
    expect(guard.canActivate(context({
      permissions: ['view_executive_panel', 'view_analytics'],
    }) as any)).toBe(true);
  });

  it.each([
    ['missing view_executive_panel', ['view_analytics']],
    ['missing view_analytics', ['view_executive_panel']],
    ['no permissions', []],
    ['missing user', undefined],
    ['malformed permissions', { not: 'an array' }],
  ])('denies when %s', (_label, permissions) => {
    const guard = new RevenueAccessGuard();
    const user = permissions === undefined
      ? undefined
      : { permissions };
    expect(guard.canActivate(context(user) as any)).toBe(false);
  });

  it('continues to proxy monthly revenue and encode query parameters', async () => {
    api.get.mockResolvedValue([{ month: '1405-09', amount: 1200 }]);

    await expect(controller.monthly('6', 'IRT')).resolves.toEqual([
      { month: '1405-09', amount: 1200 },
    ]);

    expect(api.get).toHaveBeenCalledWith(
      '/admin-api/revenue/monthly?months=6&currency=IRT',
    );
  });

  it('propagates upstream errors without replacing them with zero data', async () => {
    const upstreamError = new Error('upstream unavailable');
    api.get.mockRejectedValue(upstreamError);

    await expect(controller.mrr('IRT')).rejects.toBe(upstreamError);
    expect(api.get).toHaveBeenCalledWith('/admin-api/revenue/mrr?currency=IRT');
  });
});
