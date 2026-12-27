import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { createHash, createHmac, randomBytes } from 'crypto';

export interface RequestOptions {
  auth?: boolean;
}

@Injectable()
export class UserApiClientService {
  private readonly logger = new Logger(UserApiClientService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly adminActorSecret: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.getOrThrow<string>('USER_API_BASE_URL');
    this.apiKey = this.configService.getOrThrow<string>('USER_API_KEY');
    this.adminActorSecret = this.configService.get<string>('ADMIN_ACTOR_HMAC_SECRET') || '';
  }

  private buildHeaders(
    options: RequestOptions = { auth: true },
  ): Record<string, string> {
    const headers: Record<string, string> = {};
    if (options.auth !== false) {
      headers['x-api-key'] = this.apiKey;
    }
    return headers;
  }

  private buildAdminActorHeaders(
    method: string,
    requestPath: string,
    body: any,
    adminId: number,
  ): Record<string, string> {
    if (
      !Number.isSafeInteger(adminId) ||
      adminId <= 0 ||
      this.adminActorSecret.length < 32
    ) {
      throw new Error('Admin actor signing is not configured');
    }

    const actorId = String(adminId);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const nonce = randomBytes(18).toString('base64url');
    const bodyHash = createHash('sha256')
      .update(JSON.stringify(body ?? {}))
      .digest('hex');
    const canonical = [
      actorId,
      timestamp,
      nonce,
      method.toUpperCase(),
      requestPath,
      bodyHash,
    ].join('\n');
    const signature = createHmac('sha256', this.adminActorSecret)
      .update(canonical)
      .digest('hex');

    return {
      ...this.buildHeaders(),
      'x-admin-actor-id': actorId,
      'x-admin-timestamp': timestamp,
      'x-admin-nonce': nonce,
      'x-admin-signature': signature,
    };
  }

  async getAsAdmin<T = any>(
    path: string,
    adminId: number,
  ): Promise<T> {
    const { data } = await firstValueFrom(
      this.httpService.get<T>(`${this.baseUrl}${path}`, {
        headers: this.buildAdminActorHeaders('GET', path, {}, adminId),
      }),
    );
    return data;
  }

  async postAsAdmin<T = any>(
    path: string,
    body: any,
    adminId: number,
  ): Promise<T> {
    const { data } = await firstValueFrom(
      this.httpService.post<T>(`${this.baseUrl}${path}`, body, {
        headers: this.buildAdminActorHeaders('POST', path, body, adminId),
      }),
    );
    return data;
  }

  async postMultipartAsAdmin<T = any>(
    path: string,
    body: any,
    adminId: number,
  ): Promise<T> {
    const headers = {
      ...this.buildAdminActorHeaders('POST', path, {}, adminId),
      ...(typeof body?.getHeaders === 'function' ? body.getHeaders() : {}),
    };
    const { data } = await firstValueFrom(
      this.httpService.post<T>(`${this.baseUrl}${path}`, body, {
        headers,
        maxBodyLength: 6 * 1024 * 1024,
        maxContentLength: 2 * 1024 * 1024,
      }),
    );
    return data;
  }

  async getBinaryAsAdmin(
    path: string,
    adminId: number,
  ): Promise<{ data: Buffer; contentType: string }> {
    const response = await firstValueFrom(
      this.httpService.get<ArrayBuffer>(`${this.baseUrl}${path}`, {
        headers: this.buildAdminActorHeaders('GET', path, {}, adminId),
        responseType: 'arraybuffer',
        maxContentLength: 8 * 1024 * 1024,
      }),
    );
    return {
      data: Buffer.from(response.data),
      contentType: String(response.headers['content-type'] ?? 'application/octet-stream'),
    };
  }

  async get<T = any>(
    path: string,
    params?: Record<string, any>,
    options: RequestOptions = { auth: true },
  ): Promise<T> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<T>(`${this.baseUrl}${path}`, {
          params,
          headers: this.buildHeaders(options),
        }),
      );
      return data;
    } catch (error) {
      this.logger.error(`GET ${path} failed: ${error.message}`);
      throw error;
    }
  }

  async post<T = any>(
    path: string,
    body?: any,
    options: RequestOptions = { auth: true },
  ): Promise<T> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post<T>(`${this.baseUrl}${path}`, body, {
          headers: this.buildHeaders(options),
        }),
      );
      return data;
    } catch (error) {
      this.logger.error(`POST ${path} failed: ${error.message}`);
      throw error;
    }
  }

  async postMultipart<T = any>(
    path: string,
    body: any,
    options: RequestOptions = { auth: true },
  ): Promise<T> {
    try {
      const headers = {
        ...this.buildHeaders(options),
        ...(typeof body?.getHeaders === 'function' ? body.getHeaders() : {}),
      };
      const { data } = await firstValueFrom(
        this.httpService.post<T>(`${this.baseUrl}${path}`, body, {
          headers,
          maxBodyLength: 6 * 1024 * 1024,
          maxContentLength: 2 * 1024 * 1024,
        }),
      );
      return data;
    } catch (error) {
      this.logger.error(`POST multipart ${path} failed: ${error.message}`);
      throw error;
    }
  }

  async patch<T = any>(
    path: string,
    body?: any,
    options: RequestOptions = { auth: true },
  ): Promise<T> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.patch<T>(`${this.baseUrl}${path}`, body, {
          headers: this.buildHeaders(options),
        }),
      );
      return data;
    } catch (error) {
      this.logger.error(`PATCH ${path} failed: ${error.message}`);
      throw error;
    }
  }

  async delete<T = any>(
    path: string,
    options: RequestOptions = { auth: true },
  ): Promise<T> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.delete<T>(`${this.baseUrl}${path}`, {
          headers: this.buildHeaders(options),
        }),
      );
      return data;
    } catch (error) {
      this.logger.error(`DELETE ${path} failed: ${error.message}`);
      throw error;
    }
  }

  async getIntelligenceSnapshot(): Promise<any> {
    const { data } = await firstValueFrom(
      this.httpService.get(
        `${this.baseUrl}/admin-api/intelligence/raw-snapshot`,
        {
          headers: { 'x-api-key': this.apiKey },
        },
      ),
    );
    return data;
  }
}
