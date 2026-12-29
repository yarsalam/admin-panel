import { Injectable } from '@nestjs/common';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

@Injectable()
export class SeoStudioService {
  constructor(private readonly api: UserApiClientService) {}

  // Search Console is the source of truth for keyword/page rankings.
  async getKeywordRankings(keyword?: string) {
    const params = keyword ? `?keyword=${encodeURIComponent(keyword)}` : '';
    return this.api.get(`/admin-api/seo/keywords-ranking${params}`);
  }

  async getContentIdeas() {
    return this.api.get('/admin-api/growth/seo-studio/content-ideas');
  }

  async getHighIntentContent() {
    return this.api.get('/admin-api/growth/seo-studio/high-intent-content');
  }

  async getBehavioralKeywords() {
    return this.api.get('/admin-api/growth/seo-studio/behavioral-keywords');
  }

  async getSERPFeatures(keyword: string) {
    return this.api.get(
      `/admin-api/growth/seo-studio/serp-features?keyword=${encodeURIComponent(keyword)}`,
    );
  }

  async getCompetitorAnalysis() {
    return this.api.get('/admin-api/growth/seo-studio/competitor-analysis');
  }

  async getCompetitorChanges() {
    return this.api.get('/admin-api/growth/seo-studio/competitor-changes');
  }

  async getAIRecommendations() {
    return this.api.get('/admin-api/growth/seo-studio/ai-recommendations');
  }

  async getGoogleTrends(keyword: string, geo = 'IR') {
    return this.api.get(
      `/admin-api/growth/seo-studio/google-trends?keyword=${encodeURIComponent(keyword)}&geo=${encodeURIComponent(geo)}`,
    );
  }

  async getKeywordGap(domain: string, competitors: string[]) {
    return this.api.post('/admin-api/growth/seo-studio/keyword-gap', {
      domain,
      competitors,
    });
  }

  async getFullSeoScore() {
    const res = await this.api.get<{
      success: boolean;
      data: { metrics: any; score: any };
    }>('/admin-api/seo/full-score');

    return {
      metrics: res.data?.metrics,
      score: res.data?.score,
    };
  }

  async getRecommendations(userId: string) {
    return this.api.get(
      `/admin-api/seo/recommendations/personalized?userId=${encodeURIComponent(userId)}`,
    );
  }
}
