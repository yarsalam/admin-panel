import { BadGatewayException } from '@nestjs/common';
import { GUARDS_METADATA, MODULE_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../admin/common/guards/jwt-auth.guard';
import { SystemHealthAccessGuard } from '../infrastructure/guards/system-health-access.guard';
import { AiOpsController } from './controllers/ai-ops.controller';
import { AiOpsService } from './services/ai-ops.service';
import { AiOpsModule } from './ai-ops.module';

function guardContext(user: unknown) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  };
}

describe('QA-05 AI Ops security and upstream reliability', () => {
  let api: { get: jest.Mock };
  let service: AiOpsService;
  let controller: AiOpsController;

  beforeEach(() => {
    api = { get: jest.fn() };
    service = new AiOpsService(api as any);
    controller = new AiOpsController(service);
  });

  it('requires JWT and the dedicated access guard', () => {
    const guards =
      Reflect.getMetadata(GUARDS_METADATA, AiOpsController) || [];

    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(SystemHealthAccessGuard);
  });

  it('registers the access guard in AiOpsModule', () => {
    const providers =
      Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AiOpsModule) || [];

    expect(providers).toContain(SystemHealthAccessGuard);
  });

  it('allows users with both required permissions', () => {
    const guard = new SystemHealthAccessGuard();

    expect(
      guard.canActivate(
        guardContext({
          permissions: ['view_executive_panel', 'view_analytics'],
        }) as any,
      ),
    ).toBe(true);
  });

  it.each([
    ['missing executive permission', ['view_analytics']],
    ['missing analytics permission', ['view_executive_panel']],
    ['empty permissions', []],
    ['missing user', undefined],
    ['malformed permissions', { invalid: true }],
    ['null permissions', null],
  ])('denies access with %s', (_label, permissions) => {
    const guard = new SystemHealthAccessGuard();
    const user =
      permissions === undefined ? undefined : { permissions };

    expect(guard.canActivate(guardContext(user) as any)).toBe(false);
  });

  it('proxies the overview endpoint to the backend API', async () => {
    const payload = {
      dataAvailable: true,
      system: { status: 'healthy' },
    };
    api.get.mockResolvedValue(payload);

    await expect(service.getOverview()).resolves.toBe(payload);
    expect(api.get).toHaveBeenCalledWith('/admin-api/ai-ops/overview');
  });

  it('maps upstream failure to BadGatewayException instead of null', async () => {
    api.get.mockRejectedValue(new Error('upstream unavailable'));

    await expect(service.getOverview()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('delegates the controller route to the service', async () => {
    const payload = { dataAvailable: true };
    const spy = jest
      .spyOn(service, 'getOverview')
      .mockResolvedValue(payload as any);

    await expect(controller.getOverview()).resolves.toBe(payload);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
