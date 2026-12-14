import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

const ALLOWED_SEO_PERMISSION_GROUPS = [
  ['view_executive_panel', 'view_analytics'],
  ['view_growth_panel', 'edit_content'],
] as const;

@Injectable()
export class SeoStudioAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const permissions = request.user?.permissions;

    if (
      !Array.isArray(permissions) ||
      !permissions.every((permission) => typeof permission === 'string')
    ) {
      return false;
    }

    return ALLOWED_SEO_PERMISSION_GROUPS.some((requiredGroup) =>
      requiredGroup.every((permission) => permissions.includes(permission)),
    );
  }
}
