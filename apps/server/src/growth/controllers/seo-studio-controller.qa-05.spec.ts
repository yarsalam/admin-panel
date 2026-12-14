import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { SeoStudioAccessGuard } from '../guards/seo-studio-access.guard';
import { GrowthModule } from '../growth.module';
import { SeoStudioController } from './seo-studio.controller';

describe('QA-05 ADM-007 SeoStudioController', () => {
  let service: Record<string, jest.Mock>;
  let userApi: { get: jest.Mock };
  let controller: SeoStudioController;

  beforeEach(() => {
    service = {
      getContentIdeas: jest.fn().mockResolvedValue([{ title: 'idea' }]),
      getHighIntentContent: jest.fn().mockResolvedValue([{ keyword: 'intent' }]),
      getBehavioralKeywords: jest.fn().mockResolvedValue([{ keyword: 'behavior' }]),
      getKeywordRankings: jest.fn().mockResolvedValue([{ keyword: 'rank' }]),
      getSERPFeatures: jest.fn().mockResolvedValue({ opportunity: 'featured snippet' }),
      getCompetitorAnalysis: jest.fn().mockResolvedValue([{ competitor: 'example.com' }]),
      getCompetitorChanges: jest.fn().mockResolvedValue([{ change: 'new page' }]),
      getAIRecommendations: jest.fn().mockResolvedValue([{ title: 'recommendation' }]),
      getGoogleTrends: jest.fn().mockResolvedValue({ trend: 'up' }),
      getKeywordGap: jest.fn().mockResolvedValue({ gaps: ['keyword'] }),
      getFullSeoScore: jest.fn().mockResolvedValue({ score: 75 }),
      getRecommendations: jest.fn().mockResolvedValue([{ title: 'personalized' }]),
    };

    userApi = { get: jest.fn().mockResolvedValue({ data: 'upstream' }) };
    controller = new SeoStudioController(service as any, userApi as any);
  });

  it('requires JWT and the dedicated SEO access guard', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, SeoStudioController) || [];
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(SeoStudioAccessGuard);
  });

  it('registers SeoStudioAccessGuard in GrowthModule', () => {
    const providers = Reflect.getMetadata('providers', GrowthModule) || [];
    expect(providers).toContain(SeoStudioAccessGuard);
  });

  describe('SeoStudioAccessGuard', () => {
    const guard = new SeoStudioAccessGuard();

    const canActivate = (permissions: unknown, userPresent = true) =>
      guard.canActivate({
        switchToHttp: () => ({
          getRequest: () => ({
            user: userPresent ? { permissions } : undefined,
          }),
        }),
      } as any);

    it('allows the executive SEO permission pair', () => {
      expect(canActivate(['view_executive_panel', 'view_analytics'])).toBe(true);
    });

    it('allows the Growth SEO permission pair', () => {
      expect(canActivate(['view_growth_panel', 'edit_content'])).toBe(true);
    });

    it.each([
      ['missing executive panel permission', ['view_analytics']],
      ['missing analytics permission', ['view_executive_panel']],
      ['missing Growth panel permission', ['edit_content']],
      ['missing content permission', ['view_growth_panel']],
      ['empty permissions', []],
      ['malformed permissions', 'view_analytics'],
      ['missing permissions', undefined],
    ])('denies %s', (_label, permissions) => {
      expect(canActivate(permissions)).toBe(false);
    });

    it('denies a missing authenticated user', () => {
      expect(canActivate(['view_executive_panel', 'view_analytics'], false)).toBe(false);
    });
  });

  it('delegates content and keyword endpoints to the service', async () => {
    await expect(controller.getContentIdeas()).resolves.toEqual([{ title: 'idea' }]);
    await expect(controller.getHighIntentContent()).resolves.toEqual([{ keyword: 'intent' }]);
    await expect(controller.getBehavioralKeywords()).resolves.toEqual([{ keyword: 'behavior' }]);
    await expect(controller.getKeywordRankings('test')).resolves.toEqual([{ keyword: 'rank' }]);

    expect(service.getContentIdeas).toHaveBeenCalledTimes(1);
    expect(service.getHighIntentContent).toHaveBeenCalledTimes(1);
    expect(service.getBehavioralKeywords).toHaveBeenCalledTimes(1);
    expect(service.getKeywordRankings).toHaveBeenCalledWith('test');
  });

  it('forwards SERP and Google Trends query parameters', async () => {
    await controller.getSERPFeatures('dating');
    await controller.getGoogleTrends('dating', 'IR');

    expect(service.getSERPFeatures).toHaveBeenCalledWith('dating');
    expect(service.getGoogleTrends).toHaveBeenCalledWith('dating', 'IR');
  });

  it('delegates competitor and AI recommendation endpoints', async () => {
    await controller.getCompetitorAnalysis();
    await controller.getCompetitorChanges();
    await controller.getAIRecommendations();

    expect(service.getCompetitorAnalysis).toHaveBeenCalledTimes(1);
    expect(service.getCompetitorChanges).toHaveBeenCalledTimes(1);
    expect(service.getAIRecommendations).toHaveBeenCalledTimes(1);
  });

  it('forwards keyword-gap request body fields', async () => {
    const body = { domain: 'yarsalam.com', competitors: ['example.com'] };

    await controller.getKeywordGap(body);

    expect(service.getKeywordGap).toHaveBeenCalledWith(
      'yarsalam.com',
      ['example.com'],
    );
  });

  it('proxies SEO recommendations, funnel and monthly trends to backend API', async () => {
    await controller.getRecommendations();
    await controller.getFunnel();
    await controller.getTrendsMoM();

    expect(userApi.get).toHaveBeenNthCalledWith(1, '/admin-api/seo/recommendations');
    expect(userApi.get).toHaveBeenNthCalledWith(2, '/admin-api/seo/funnel');
    expect(userApi.get).toHaveBeenNthCalledWith(3, '/admin-api/seo/trends-mom');
  });

  it('forwards traffic history days parameter to backend API', async () => {
    await controller.getTrafficProxyHistory('30');

    expect(userApi.get).toHaveBeenCalledWith(
      '/admin-api/seo/traffic-proxy-history?days=30',
    );
  });

  it('delegates full SEO score and personalized recommendations', async () => {
    await expect(controller.getFullSeoScore()).resolves.toEqual({ score: 75 });
    await expect(controller.getPersonalizedRecommendations('user-123'))
      .resolves.toEqual([{ title: 'personalized' }]);

    expect(service.getFullSeoScore).toHaveBeenCalledTimes(1);
    expect(service.getRecommendations).toHaveBeenCalledWith('user-123');
  });

  it('propagates backend API errors instead of fabricating SEO data', async () => {
    const upstreamError = new Error('SEO provider unavailable');
    userApi.get.mockRejectedValue(upstreamError);

    await expect(controller.getFunnel()).rejects.toBe(upstreamError);
  });
});
