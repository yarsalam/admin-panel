import { BadGatewayException } from '@nestjs/common';
import { SystemHealthController } from './system-health.controller';
import { SystemHealthService } from '../services/system-health.service';

describe('QA-05 ADM-008 System Health', () => {
  let api: { get: jest.Mock };
  let service: SystemHealthService;
  let controller: SystemHealthController;

  beforeEach(() => {
    api = { get: jest.fn() };
    service = new SystemHealthService(api as any);
    controller = new SystemHealthController(service);
  });

  it('proxies the overview endpoint to the backend API', async () => {
    const payload = { dataAvailable: true, system: { cpu: { average: 20 } } };
    api.get.mockResolvedValue(payload);

    await expect(service.getOverview()).resolves.toBe(payload);
    expect(api.get).toHaveBeenCalledWith('/admin-api/system-health/overview');
  });

  it('proxies the services-status endpoint to the backend API', async () => {
    const payload = [{ name: 'database', status: 'up', latencyMs: 4 }];
    api.get.mockResolvedValue(payload);

    await expect(service.getServicesStatus()).resolves.toBe(payload);
    expect(api.get).toHaveBeenCalledWith(
      '/admin-api/system-health/services-status',
    );
  });

  it('propagates overview upstream failure as BadGatewayException', async () => {
    api.get.mockRejectedValue(new Error('upstream unavailable'));

    await expect(service.getOverview()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('propagates services-status upstream failure as BadGatewayException', async () => {
    api.get.mockRejectedValue(new Error('upstream unavailable'));

    await expect(service.getServicesStatus()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('delegates the overview controller route to the service', async () => {
    const payload = { dataAvailable: true };
    const spy = jest
      .spyOn(service, 'getOverview')
      .mockResolvedValue(payload as any);

    await expect(controller.getOverview()).resolves.toBe(payload);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('delegates the services-status controller route to the service', async () => {
    const payload = [{ name: 'api', status: 'up', latencyMs: 10 }];
    const spy = jest
      .spyOn(service, 'getServicesStatus')
      .mockResolvedValue(payload as any);

    await expect(controller.getServicesStatus()).resolves.toBe(payload);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});


import { GUARDS_METADATA, MODULE_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { SystemHealthAccessGuard } from '../guards/system-health-access.guard';
import { InfrastructureModule } from '../infrastructure.module';

function guardContext(user: unknown) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  };
}

describe('QA-05 ADM-008 System Health API security', () => {
  it('requires JWT and the dedicated access guard on the controller', () => {
    const guards =
      Reflect.getMetadata(GUARDS_METADATA, SystemHealthController) || [];

    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(SystemHealthAccessGuard);
  });

  it('registers the dedicated access guard in InfrastructureModule', () => {
    const providers =
      Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InfrastructureModule) || [];

    expect(providers).toContain(SystemHealthAccessGuard);
  });

  it('allows only users with both required permissions', () => {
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
});
