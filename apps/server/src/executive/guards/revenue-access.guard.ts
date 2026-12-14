import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

const REQUIRED_REVENUE_PERMISSIONS = [
  'view_executive_panel',
  'view_analytics',
] as const;

@Injectable()
export class RevenueAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const permissions = request.user?.permissions;

    return (
      Array.isArray(permissions) &&
      REQUIRED_REVENUE_PERMISSIONS.every((permission) =>
        permissions.includes(permission),
      )
    );
  }
}
