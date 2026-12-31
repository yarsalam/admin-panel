import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TicketsService {
  private readonly qaTicketApiBaseUrl: string;
  private readonly qaTicketApiKey: string;

  constructor(
    private readonly http: HttpService,
    config: ConfigService,
  ) {
    this.qaTicketApiBaseUrl = config
      .getOrThrow<string>('QA_TICKET_API_BASE_URL')
      .replace(/\/+$/, '');
    this.qaTicketApiKey = config.getOrThrow<string>('QA_TICKET_API_KEY');
  }

  private async request<T>(
    method: 'GET' | 'POST',
    path: string,
    options: {
      params?: Record<string, string>;
      body?: Record<string, unknown>;
    } = {},
  ): Promise<T> {
    const { data } = await firstValueFrom(
      this.http.request<T>({
        method,
        url: `${this.qaTicketApiBaseUrl}${path}`,
        params: options.params,
        data: options.body,
        headers: { 'x-api-key': this.qaTicketApiKey },
      }),
    );
    return data;
  }

  async getTickets(status?: string, priority?: string) {
    const params: Record<string, string> = {};
    if (status) params.status = status;
    if (priority) params.priority = priority;
    return this.request('GET', '/admin-api/safety/tickets', { params });
  }

  async getTicketStats() {
    return this.request('GET', '/admin-api/safety/tickets/stats');
  }

  async getTicketDetail(ticketId: number) {
    return this.request('GET', `/admin-api/safety/tickets/${ticketId}`);
  }

  async getAIAnalysis(ticketId: number) {
    return this.request(
      'GET',
      `/admin-api/safety/tickets/${ticketId}/ai-analysis`,
    );
  }

  async resolveTicket(ticketId: number, resolution: string) {
    return this.request(
      'POST',
      `/admin-api/safety/tickets/${ticketId}/resolve`,
      { body: { resolution } },
    );
  }

  async addMessage(ticketId: number, userId: number, content: string) {
    return this.request(
      'POST',
      `/admin-api/safety/tickets/${ticketId}/messages`,
      { body: { userId, content } },
    );
  }

  async reAnalyzeTicket(ticketId: number, content: string, userId: number) {
    return this.request(
      'POST',
      `/admin-api/safety/tickets/${ticketId}/re-analyze`,
      { body: { content, userId } },
    );
  }
}
