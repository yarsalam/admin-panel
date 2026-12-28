import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { SystemHealthAccessGuard } from '../../infrastructure/guards/system-health-access.guard';
import { RolesGuard } from '../../admin/common/guards/roles.guard';
import { Roles } from '../../admin/common/decorators/roles.decorator';
import { AiOpsService } from '../services/ai-ops.service';

@Controller('ai-ops')
@UseGuards(JwtAuthGuard, SystemHealthAccessGuard)
export class AiOpsController {
  constructor(private readonly aiOpsService: AiOpsService) {}

  @Get('feedback')
  getFeedback(@Query('limit') limit = '50') {
    return this.aiOpsService.getFeedback(limit);
  }

  @Get('overview')
  getOverview() {
    return this.aiOpsService.getOverview();
  }

  @Get('models')
  async getModels(@Req() request: any) {
    const models = await this.aiOpsService.getModels();
    return { ...models, canManage: request.user?.role === 'superadmin' };
  }

  @Post('models/:service/promote')
  @UseGuards(RolesGuard)
  @Roles('superadmin')
  promoteModel(
    @Param('service') service: string,
    @Body() body: { version: string },
  ) {
    if (!['feedback', 'uplift'].includes(service) || !body?.version?.trim()) {
      throw new BadRequestException('A supported model service and version are required');
    }
    return this.aiOpsService.promoteModel(
      service as 'feedback' | 'uplift',
      body.version,
    );
  }

  @Post('models/:service/rollback')
  @UseGuards(RolesGuard)
  @Roles('superadmin')
  rollbackModel(@Param('service') service: string) {
    if (!['feedback', 'uplift'].includes(service)) {
      throw new BadRequestException('Unsupported model service');
    }
    return this.aiOpsService.rollbackModel(service as 'feedback' | 'uplift');
  }
}
