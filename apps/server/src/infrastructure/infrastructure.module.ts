import { Module } from '@nestjs/common';
import { SystemHealthController } from './controllers/system-health.controller';
import { SystemHealthService } from './services/system-health.service';
import { UserApiClientModule } from '../admin/common/api-client/user-api-client.module';
import { SystemHealthAccessGuard } from './guards/system-health-access.guard';

@Module({
  imports: [UserApiClientModule],
  controllers: [SystemHealthController],
  providers: [SystemHealthService, SystemHealthAccessGuard],
})
export class InfrastructureModule {}
