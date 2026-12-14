import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Param,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../admin/common/guards/permissions.guard';
import { RequirePermissions } from '../../admin/common/decorators/roles.decorator';
import { ModerationService } from '../services/moderation.service';

type AuthenticatedAdminRequest = Request & {
  user?: { id?: number };
};

@Controller('safety/moderation')
@UseGuards(JwtAuthGuard)
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Get('images')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_images')
  getFlaggedImages(@Req() request: AuthenticatedAdminRequest) {
    return this.moderationService.getFlaggedImages(
      this.getActorId(request),
    );
  }

  @Get('messages')
  getFlaggedMessages() {
    return this.moderationService.getFlaggedMessages();
  }

  @Post('approve/:type/:id')
  approve(
    @Param('type') type: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    if (type !== 'message') {
      throw new BadRequestException(
        'Image moderation must use the dedicated image moderation endpoint',
      );
    }
    return this.moderationService.approveContent('message', id);
  }

  @Post('reject/:type/:id')
  reject(
    @Param('type') type: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    if (type !== 'message') {
      throw new BadRequestException(
        'Image moderation must use the dedicated image moderation endpoint',
      );
    }
    return this.moderationService.rejectContent('message', id);
  }

  @Post('check')
  manualCheck(
    @Body() body: { text: string; senderId: number; receiverId: number },
  ) {
    return this.moderationService.reModerate(
      body.text,
      body.senderId,
      body.receiverId,
    );
  }

  @Post('batch-check')
  batchCheck(@Body() items: any[]) {
    return this.moderationService.batchModerate(items);
  }

  @Get('stats')
  getStats() {
    return this.moderationService.getModerationStats();
  }

  @Post('cache/clear')
  clearCache() {
    return this.moderationService.clearModerationCache();
  }

  private getActorId(request: AuthenticatedAdminRequest): number {
    const actorId = request.user?.id;
    if (
      typeof actorId !== 'number' ||
      !Number.isSafeInteger(actorId) ||
      actorId <= 0
    ) {
      throw new BadRequestException('Authenticated admin actor is required');
    }
    return actorId;
  }
}
