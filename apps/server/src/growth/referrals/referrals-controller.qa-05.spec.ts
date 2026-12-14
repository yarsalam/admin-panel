import { GUARDS_METADATA } from '@nestjs/common/constants';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { PermissionsGuard } from '../../admin/common/guards/permissions.guard';
import { PERMISSIONS_KEY } from '../../admin/common/decorators/roles.decorator';
import { ReferralsController } from './referrals.controller';
import { ReferralsModule } from './referrals.module';

describe('QA-05 ADM-002 — Referrals permission enforcement', () => {
  const prototype = ReferralsController.prototype;

  it.each(['createCampaign', 'updateCampaign', 'deleteCampaign'])(
    '%s installs PermissionsGuard and requires manage_referral_campaigns',
    (methodName) => {
      const handler = (prototype as any)[methodName];
      const guards = Reflect.getMetadata(GUARDS_METADATA, handler) || [];

      expect(guards).toContain(PermissionsGuard);
      expect(Reflect.getMetadata(PERMISSIONS_KEY, handler)).toEqual([
        'manage_referral_campaigns',
      ]);
    },
  );

  it('registers PermissionsGuard as a ReferralsModule provider', () => {
    const providers =
      Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ReferralsModule) || [];

    expect(providers).toContain(PermissionsGuard);
  });

  it('keeps JWT authentication at controller level', () => {
    const guards =
      Reflect.getMetadata(GUARDS_METADATA, ReferralsController) || [];

    expect(guards.length).toBeGreaterThan(0);
  });

  it('does not add permission requirements to read-only campaign listing', () => {
    expect(
      Reflect.getMetadata(PERMISSIONS_KEY, prototype.getCampaigns),
    ).toBeUndefined();

    expect(
      Reflect.getMetadata(
        GUARDS_METADATA,
        prototype.getCampaigns,
      ) || [],
    ).not.toContain(PermissionsGuard);
  });
});
