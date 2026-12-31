import { of, throwError } from 'rxjs';
import { TicketsService } from './tickets.service';

describe('TicketsService QA API contract', () => {
  let service: TicketsService;
  let http: { request: jest.Mock };
  let config: { getOrThrow: jest.Mock };

  beforeEach(() => {
    http = { request: jest.fn() };
    config = {
      getOrThrow: jest.fn((key: string) => {
        if (key === 'QA_TICKET_API_BASE_URL') {
          return 'http://yarsalam-p10-qa-backend:5000/';
        }
        if (key === 'QA_TICKET_API_KEY') return 'qa-test-key';
        throw new Error(`Unexpected config key: ${key}`);
      }),
    };
    service = new TicketsService(http as any, config as any);
    http.request.mockReturnValue(of({ data: [] }));
  });

  it('uses the isolated QA URL, API key, and ticket filters', async () => {
    await expect(service.getTickets('open', 'high')).resolves.toEqual([]);

    expect(http.request).toHaveBeenCalledWith({
      method: 'GET',
      url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets',
      params: { status: 'open', priority: 'high' },
      data: undefined,
      headers: { 'x-api-key': 'qa-test-key' },
    });
  });

  it('loads ticket statistics from the QA backend', async () => {
    await service.getTicketStats();

    expect(http.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets/stats',
      }),
    );
  });

  it('loads ticket details and stored AI analysis from QA', async () => {
    await service.getTicketDetail(42);
    await service.getAIAnalysis(42);

    expect(http.request).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets/42',
      }),
    );
    expect(http.request).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets/42/ai-analysis',
      }),
    );
  });

  it('sends ticket mutations to QA with the expected payloads', async () => {
    await service.resolveTicket(42, 'fixed');
    await service.addMessage(42, 7, 'reply');
    await service.reAnalyzeTicket(42, 'follow-up', 7);

    expect(http.request).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        method: 'POST',
        url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets/42/resolve',
        data: { resolution: 'fixed' },
      }),
    );
    expect(http.request).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        method: 'POST',
        url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets/42/messages',
        data: { userId: 7, content: 'reply' },
      }),
    );
    expect(http.request).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        method: 'POST',
        url: 'http://yarsalam-p10-qa-backend:5000/admin-api/safety/tickets/42/re-analyze',
        data: { content: 'follow-up', userId: 7 },
      }),
    );
  });

  it('propagates QA API failures instead of returning fallback data', async () => {
    const error = new Error('QA backend unavailable');
    http.request.mockReturnValue(throwError(() => error));

    await expect(service.getTickets()).rejects.toBe(error);
  });
});
