import { Module } from '@nestjs/common';
import { AiOpsController } from './controllers/ai-ops.controller';
import { AiOpsService } from './services/ai-ops.service';
import { UserApiClientModule } from '../admin/common/api-client/user-api-client.module';
import { SystemHealthAccessGuard } from '../infrastructure/guards/system-health-access.guard';

@Module({
  imports: [UserApiClientModule],
  controllers: [AiOpsController],
  providers: [AiOpsService, SystemHealthAccessGuard],
})
export class AiOpsModule {}
