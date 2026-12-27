import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  Req,
  Header,
  StreamableFile,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../admin/common/guards/permissions.guard';
import { RequirePermissions } from '../../admin/common/decorators/roles.decorator';
import { UserDetailService } from '../services/user-detail.service';

type AuthenticatedAdminRequest = Request & {
  user?: { id?: number };
};

@Controller('safety/users')
@UseGuards(JwtAuthGuard)
export class UserDetailController {
  constructor(private readonly svc: UserDetailService) {}

  @Get(':id/360')
  get360(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedAdminRequest,
  ) {
    return this.svc.get360(id, this.getActorId(request));
  }

  @Get(':id/trust')
  getTrust(@Param('id', ParseIntPipe) id: number) {
    return this.svc.getTrust(id);
  }

  @Post(':id/trust/override')
  overrideTrust(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { score: number; reason: string },
  ) {
    return this.svc.overrideTrust(id, body.score, body.reason);
  }

  @Get(':id/devices')
  getDevices(@Param('id', ParseIntPipe) id: number) {
    return this.svc.getDevices(id);
  }

  @Post(':id/devices/:deviceId/flag')
  flagDevice(
    @Param('id', ParseIntPipe) id: number,
    @Param('deviceId') deviceId: string,
    @Body() body: { reason: string },
  ) {
    return this.svc.flagDevice(id, deviceId, body.reason);
  }

  @Delete(':id/devices/:deviceId')
  @HttpCode(HttpStatus.NO_CONTENT)
  revokeDevice(
    @Param('id', ParseIntPipe) id: number,
    @Param('deviceId') deviceId: string,
  ) {
    return this.svc.revokeDevice(id, deviceId);
  }

  @Get(':id/phones')
  getPhones(@Param('id', ParseIntPipe) id: number) {
    return this.svc.getPhones(id);
  }

  @Post(':id/phones/:phoneId/block')
  blockPhone(
    @Param('id', ParseIntPipe) id: number,
    @Param('phoneId', ParseIntPipe) phoneId: number,
  ) {
    return this.svc.blockPhone(id, phoneId);
  }

  @Get(':id/relations')
  getRelations(
    @Param('id', ParseIntPipe) id: number,
    @Query('type') type?: string,
  ) {
    return this.svc.getRelations(id, type);
  }

  @Delete(':id/relations/:targetId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeRelation(
    @Param('id', ParseIntPipe) id: number,
    @Param('targetId', ParseIntPipe) targetId: number,
  ) {
    return this.svc.removeRelation(id, targetId);
  }

  @Get(':id/personality')
  getPersonality(@Param('id', ParseIntPipe) id: number) {
    return this.svc.getPersonality(id);
  }

  @Get(':id/badges')
  getBadges(@Param('id', ParseIntPipe) id: number) {
    return this.svc.getBadges(id);
  }

  @Get(':id/metrics')
  getMetrics(@Param('id', ParseIntPipe) id: number) {
    return this.svc.getMetrics(id);
  }

  @Get(':id/notifications')
  getNotifications(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit') limit = '20',
  ) {
    return this.svc.getNotifications(id);
  }

  @Post(':id/notifications/send')
  sendNotification(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { title: string; body: string; channels?: string[] },
  ) {
    return this.svc.sendNotification(id, body);
  }

  @Post(':id/images/:imageId/requeue')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_images')
  requeueImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Req() request: AuthenticatedAdminRequest,
  ) {
    return this.svc.requeueImage(
      id,
      imageId,
      this.getActorId(request),
    );
  }

  @Get(':id/images')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_images')
  getImages(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedAdminRequest,
  ) {
    return this.svc.getImages(id, this.getActorId(request));
  }

  @Get(':id/images/:imageId/preview')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_images')
  @Header('Content-Type', 'image/webp')
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @Header('Pragma', 'no-cache')
  @Header('X-Content-Type-Options', 'nosniff')
  async previewImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Query('size') size = '400',
    @Req() request: AuthenticatedAdminRequest,
  ): Promise<StreamableFile> {
    if (!['100', '400', '800'].includes(size)) {
      throw new BadRequestException('Invalid image size');
    }

    const stream = await this.svc.getImagePreview(
      id,
      imageId,
      size,
      this.getActorId(request),
    );
    return new StreamableFile(stream);
  }

  @Post(':id/images/:imageId/approve')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_images')
  approveImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Body() body: { reason?: string },
    @Req() request: AuthenticatedAdminRequest,
  ) {
    return this.svc.approveImage(
      id,
      imageId,
      body?.reason?.trim() || undefined,
      this.getActorId(request),
    );
  }

  @Post(':id/images/:imageId/reject')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_images')
  rejectImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Body() body: { reason?: string },
    @Req() request: AuthenticatedAdminRequest,
  ) {
    const reason = body?.reason?.trim();
    if (!reason) {
      throw new BadRequestException('A rejection reason is required');
    }
    return this.svc.rejectImage(
      id,
      imageId,
      reason,
      this.getActorId(request),
    );
  }

  private getActorId(request: AuthenticatedAdminRequest): number {
    const actorId = request.user?.id;
    if (
      typeof actorId !== 'number' ||
      !Number.isSafeInteger(actorId) ||
      actorId <= 0
    ) {
      throw new UnauthorizedException('Authenticated admin actor is required');
    }
    return actorId;
  }
}
