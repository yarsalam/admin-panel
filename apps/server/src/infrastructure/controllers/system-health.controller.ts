import { Controller, Get, UseGuards } from '@nestjs/common';
import { SystemHealthService } from '../services/system-health.service';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { SystemHealthAccessGuard } from '../guards/system-health-access.guard';

@Controller('infrastructure/system-health')
@UseGuards(JwtAuthGuard, SystemHealthAccessGuard)
export class SystemHealthController {
  constructor(private readonly systemHealthService: SystemHealthService) {}

  @Get('overview')
  getOverview() {
    return this.systemHealthService.getOverview();
  }

  @Get('services-status')
  getServicesStatus() {
    return this.systemHealthService.getServicesStatus();
  }
}
