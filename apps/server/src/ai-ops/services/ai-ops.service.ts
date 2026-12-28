import { BadGatewayException, Injectable } from '@nestjs/common';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

@Injectable()
export class AiOpsService {
  constructor(private readonly api: UserApiClientService) {}

  async getFeedback(limit = '50') {
    try {
      const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50));
      return await this.api.get(`/admin-api/ai-ops/feedback?limit=${safeLimit}`);
    } catch {
      throw new BadGatewayException('AI feedback list upstream unavailable');
    }
  }

  async getOverview() {
    try {
      return await this.api.get('/admin-api/ai-ops/overview');
    } catch {
      throw new BadGatewayException('AI Ops overview upstream unavailable');
    }
  }

  async getModels() {
    try {
      return await this.api.get('/admin-api/ai-ops/models');
    } catch {
      throw new BadGatewayException('AI model registry upstream unavailable');
    }
  }

  async promoteModel(service: 'feedback' | 'uplift', version: string) {
    try {
      return await this.api.post(
        `/admin-api/ai-ops/models/${service}/promote`,
        { version },
      );
    } catch {
      throw new BadGatewayException('AI model promotion upstream unavailable');
    }
  }

  async rollbackModel(service: 'feedback' | 'uplift') {
    try {
      return await this.api.post(
        `/admin-api/ai-ops/models/${service}/rollback`,
        {},
      );
    } catch {
      throw new BadGatewayException('AI model rollback upstream unavailable');
    }
  }
}
