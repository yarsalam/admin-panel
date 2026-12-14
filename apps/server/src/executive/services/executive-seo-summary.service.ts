import { Injectable } from '@nestjs/common';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

@Injectable()
export class ExecutiveSeoSummaryService {
  constructor(private readonly userApi: UserApiClientService) {}

  async getSummary() {
    const data = await this.userApi.get<any>('/admin-api/seo/dashboard');

    const technical = data?.technical ?? {};
    const recommendations =
      data?.competitor?.opportunities?.missingKeywords ?? [];

    return {
      overallScore: technical.seoScore ?? 0,
      grade:
        technical.seoScore >= 90 ? 'A' : technical.seoScore >= 70 ? 'B' : 'C',
      topRecommendations: recommendations.slice(0, 3),
      clicks: technical.clicks ?? 0,
      impressions: technical.impressions ?? 0,
      avgCTR: technical.avgCTR ?? 0,
      avgPosition: technical.avgPosition ?? 0,
      generatedAt: new Date(),
    };
  }
}
