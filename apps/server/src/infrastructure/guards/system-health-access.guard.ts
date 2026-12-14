import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

const REQUIRED_SYSTEM_HEALTH_PERMISSIONS = [
  'view_executive_panel',
  'view_analytics',
] as const;

@Injectable()
export class SystemHealthAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const permissions = request.user?.permissions;

    return (
      Array.isArray(permissions) &&
      REQUIRED_SYSTEM_HEALTH_PERMISSIONS.every((permission) =>
        permissions.includes(permission),
      )
    );
  }
}
