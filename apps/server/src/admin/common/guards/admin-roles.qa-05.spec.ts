import { RolesGuard } from './roles.guard';
import { PermissionsGuard } from './permissions.guard';
import { RoleDefaultPermissions } from '../../auth/role-permissions';

describe('QA-05 ADM-002 — Admin access guards', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  };

  const context = (user: any) => ({
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as any);

  beforeEach(() => jest.clearAllMocks());

  it('allows an explicitly permitted role', () => {
    reflector.getAllAndOverride.mockReturnValue(['superadmin']);
    expect(new RolesGuard(reflector as any).canActivate(
      context({ role: 'superadmin' }),
    )).toBe(true);
  });

  it('denies a role outside the allowed roles', () => {
    reflector.getAllAndOverride.mockReturnValue(['superadmin']);
    expect(new RolesGuard(reflector as any).canActivate(
      context({ role: 'marketing' }),
    )).toBe(false);
  });

  it('allows a user with at least one required permission', () => {
    reflector.getAllAndOverride.mockReturnValue(['users.read', 'users.write']);
    expect(new PermissionsGuard(reflector as any).canActivate(
      context({ permissions: ['users.read'] }),
    )).toBe(true);
  });

  it('denies a user with none of the required permissions', () => {
    reflector.getAllAndOverride.mockReturnValue(['users.read']);
    expect(new PermissionsGuard(reflector as any).canActivate(
      context({ permissions: [] }),
    )).toBe(false);
  });

  it('allows access when no role metadata exists', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(new RolesGuard(reflector as any).canActivate(
      context({ role: 'marketing' }),
    )).toBe(true);
  });
  it('allows image moderation only when moderate_images is explicitly granted', () => {
    reflector.getAllAndOverride.mockReturnValue(['moderate_images']);

    expect(new PermissionsGuard(reflector as any).canActivate(
      context({ id: 1, permissions: ['moderate_images'] }),
    )).toBe(true);
  });

  it('denies image moderation when the user has unrelated permissions', () => {
    reflector.getAllAndOverride.mockReturnValue(['moderate_images']);

    expect(new PermissionsGuard(reflector as any).canActivate(
      context({ id: 2, role: 'support', permissions: ['manage_users', 'view_safety_panel'] }),
    )).toBe(false);
  });

  it('fails closed when the authenticated user or permissions are missing', () => {
    reflector.getAllAndOverride.mockReturnValue(['moderate_images']);
    const guard = new PermissionsGuard(reflector as any);

    expect(guard.canActivate(context(undefined))).toBe(false);
    expect(guard.canActivate(context({ id: 3 }))).toBe(false);
    expect(guard.canActivate(context({ id: 4, permissions: [] }))).toBe(false);
  });

  it('grants moderate_images by default only to superadmin', () => {
    expect(RoleDefaultPermissions.superadmin).toContain('moderate_images');
    expect(RoleDefaultPermissions.support).not.toContain('moderate_images');
  });

  it('grants moderate_reports by default only to superadmin', () => {
    expect(RoleDefaultPermissions.superadmin).toContain('moderate_reports');
    expect(RoleDefaultPermissions.support).not.toContain('moderate_reports');
    expect(RoleDefaultPermissions.marketing).not.toContain('moderate_reports');
    expect(RoleDefaultPermissions.product).not.toContain('moderate_reports');
  });

  it('denies report moderation to an admin without moderate_reports', () => {
    reflector.getAllAndOverride.mockReturnValue(['moderate_reports']);
    expect(new PermissionsGuard(reflector as any).canActivate(
      context({ id: 2, role: 'support', permissions: ['view_safety_panel'] }),
    )).toBe(false);
  });

});
