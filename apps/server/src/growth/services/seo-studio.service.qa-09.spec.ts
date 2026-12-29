import { SeoStudioService } from './seo-studio.service';

describe('SeoStudioService upstream contracts', () => {
  let api: { get: jest.Mock; post: jest.Mock };
  let service: SeoStudioService;

  beforeEach(() => {
    api = { get: jest.fn().mockResolvedValue([]), post: jest.fn().mockResolvedValue([]) };
    service = new SeoStudioService(api as any);
  });

  it('keeps Search Console as the keyword-ranking source', async () => {
    await service.getKeywordRankings('dating');
    expect(api.get).toHaveBeenCalledWith('/admin-api/seo/keywords-ranking?keyword=dating');
  });

  it('uses separate backend endpoints for content ideas and high-intent content', async () => {
    await service.getContentIdeas();
    await service.getHighIntentContent();
    expect(api.get).toHaveBeenNthCalledWith(1, '/admin-api/growth/seo-studio/content-ideas');
    expect(api.get).toHaveBeenNthCalledWith(2, '/admin-api/growth/seo-studio/high-intent-content');
    expect(api.get.mock.calls[0][0]).not.toBe(api.get.mock.calls[1][0]);
  });

  it('uses the verified growth SEO routes for behavioral and competitor data', async () => {
    await service.getBehavioralKeywords();
    await service.getCompetitorAnalysis();
    await service.getCompetitorChanges();
    expect(api.get).toHaveBeenCalledWith('/admin-api/growth/seo-studio/behavioral-keywords');
    expect(api.get).toHaveBeenCalledWith('/admin-api/growth/seo-studio/competitor-analysis');
    expect(api.get).toHaveBeenCalledWith('/admin-api/growth/seo-studio/competitor-changes');
  });

  it('does not present generic SEO scoring as the AI recommender', async () => {
    await service.getAIRecommendations();
    expect(api.get).toHaveBeenCalledWith('/admin-api/growth/seo-studio/ai-recommendations');
  });

  it('propagates provider failures instead of converting them into empty successful data', async () => {
    const error = new Error('upstream unavailable');
    api.get.mockRejectedValueOnce(error);
    await expect(service.getContentIdeas()).rejects.toBe(error);
  });
});
