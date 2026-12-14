import { ExecutiveSeoSummaryService } from './executive-seo-summary.service';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

describe('QA-05 ADM-009 — Executive SEO Backend connectivity', () => {
  it('uses the shared authenticated Backend client and preserves the successful response contract', async () => {
    const payload = {
      technical: {
        seoScore: 92,
        clicks: 120,
        impressions: 2400,
        avgCTR: 5,
        avgPosition: 3.2,
      },
      competitor: {
        opportunities: {
          missingKeywords: ['keyword-1', 'keyword-2', 'keyword-3', 'keyword-4'],
        },
      },
    };
    const userApi = {
      get: jest.fn().mockResolvedValue(payload),
    };
    const service = new ExecutiveSeoSummaryService(
      userApi as unknown as UserApiClientService,
    );

    const result = await service.getSummary();

    expect(userApi.get).toHaveBeenCalledTimes(1);
    expect(userApi.get).toHaveBeenCalledWith('/admin-api/seo/dashboard');
    expect(result).toMatchObject({
      overallScore: 92,
      grade: 'A',
      topRecommendations: ['keyword-1', 'keyword-2', 'keyword-3'],
      clicks: 120,
      impressions: 2400,
      avgCTR: 5,
      avgPosition: 3.2,
    });
    expect(result.generatedAt).toBeInstanceOf(Date);
  });

  it('propagates Backend failures instead of returning fabricated zero metrics', async () => {
    const upstreamError = new Error('backend unavailable');
    const userApi = {
      get: jest.fn().mockRejectedValue(upstreamError),
    };
    const service = new ExecutiveSeoSummaryService(
      userApi as unknown as UserApiClientService,
    );

    await expect(service.getSummary()).rejects.toBe(upstreamError);
    expect(userApi.get).toHaveBeenCalledWith('/admin-api/seo/dashboard');
  });
});
