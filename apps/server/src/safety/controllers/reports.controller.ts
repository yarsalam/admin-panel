import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  ParseIntPipe,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../admin/common/guards/permissions.guard';
import { RequirePermissions } from '../../admin/common/decorators/roles.decorator';
import {
  ReportsService,
  ReportAdminActionBody,
  ReportBlockCreateBody,
  ReportBlockExtendBody,
} from '../services/reports.service';

type AuthenticatedAdminRequest = Request & {
  user?: { id?: number };
};

@Controller('safety/reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @UseGuards(PermissionsGuard)
  @RequirePermissions('view_safety_panel')
  getAll(@Query('status') status?: string) {
    return this.reportsService.getReports(status);
  }

  @Post(':id/confirm')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_reports')
  confirm(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedAdminRequest,
    @Body() body: ReportAdminActionBody,
  ) {
    this.validateActionBody(body);
    return this.reportsService.confirmReport(
      id,
      this.getActorId(request),
      body,
    );
  }

  @Post(':id/reject')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_reports')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedAdminRequest,
    @Body() body: ReportAdminActionBody,
  ) {
    this.validateActionBody(body);
    return this.reportsService.rejectReport(
      id,
      this.getActorId(request),
      body,
    );
  }

  @Post(':id/block')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_reports')
  blockUser(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedAdminRequest,
    @Body() body: ReportBlockCreateBody,
  ) {
    this.validateActionBody(body);
    if (!Object.prototype.hasOwnProperty.call(body ?? {}, 'endsAt')) {
      throw new BadRequestException('endsAt must be explicitly provided');
    }
    if (
      body.endsAt !== null &&
      (typeof body.endsAt !== 'string' ||
        !Number.isFinite(Date.parse(body.endsAt)) ||
        new Date(body.endsAt).getTime() <= Date.now())
    ) {
      throw new BadRequestException('endsAt must be null or a future date');
    }

    return this.reportsService.blockUser(
      id,
      this.getActorId(request),
      body,
    );
  }

  @Post('blocks/:blockId/extend')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_reports')
  extendBlock(
    @Param('blockId', ParseIntPipe) blockId: number,
    @Req() request: AuthenticatedAdminRequest,
    @Body() body: ReportBlockExtendBody,
  ) {
    this.validateActionBody(body);
    if (
      typeof body.newEndsAt !== 'string' ||
      !Number.isFinite(Date.parse(body.newEndsAt)) ||
      new Date(body.newEndsAt).getTime() <= Date.now()
    ) {
      throw new BadRequestException('newEndsAt must be a future date');
    }

    return this.reportsService.extendBlock(
      blockId,
      this.getActorId(request),
      body,
    );
  }

  @Post('blocks/:blockId/indefinite')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_reports')
  makeBlockIndefinite(
    @Param('blockId', ParseIntPipe) blockId: number,
    @Req() request: AuthenticatedAdminRequest,
    @Body() body: ReportAdminActionBody,
  ) {
    this.validateActionBody(body);
    return this.reportsService.makeBlockIndefinite(
      blockId,
      this.getActorId(request),
      body,
    );
  }

  @Post('blocks/:blockId/revoke')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('moderate_reports')
  revokeBlock(
    @Param('blockId', ParseIntPipe) blockId: number,
    @Req() request: AuthenticatedAdminRequest,
    @Body() body: ReportAdminActionBody,
  ) {
    this.validateActionBody(body);
    return this.reportsService.revokeBlock(
      blockId,
      this.getActorId(request),
      body,
    );
  }

  private getActorId(request: AuthenticatedAdminRequest): number {
    const actorId = request.user?.id;
    if (
      typeof actorId !== 'number' ||
      !Number.isSafeInteger(actorId) ||
      actorId <= 0
    ) {
      throw new UnauthorizedException(
        'Authenticated admin actor is required',
      );
    }
    return actorId;
  }

  private validateActionBody(
    body: ReportAdminActionBody | null | undefined,
  ): asserts body is ReportAdminActionBody {
    if (
      !body ||
      typeof body.reason !== 'string' ||
      !body.reason.trim() ||
      body.reason.trim().length > 2000 ||
      typeof body.operationId !== 'string' ||
      !body.operationId.trim() ||
      body.operationId.trim().length > 96
    ) {
      throw new BadRequestException(
        'A non-empty reason and operationId (max 96 characters) are required',
      );
    }
  }
}
