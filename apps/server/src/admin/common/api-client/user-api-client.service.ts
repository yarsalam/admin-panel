import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import {
  createHash,
  createHmac,
  randomBytes,
} from 'node:crypto';
import type { Readable } from 'node:stream';

export interface RequestOptions {
  auth?: boolean;
}

@Injectable()
export class UserApiClientService {
  private readonly logger = new Logger(UserApiClientService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly actorHmacSecret: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.getOrThrow<string>('USER_API_BASE_URL');
    this.apiKey = this.configService.getOrThrow<string>('USER_API_KEY');
    this.actorHmacSecret =
      this.configService.getOrThrow<string>('ADMIN_ACTOR_HMAC_SECRET');

    if (Buffer.byteLength(this.actorHmacSecret, 'utf8') < 32) {
      throw new Error('ADMIN_ACTOR_HMAC_SECRET must contain at least 32 bytes');
    }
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


  private signedHeaders(
    actorId: number,
    method: string,
    requestPath: string,
    body: unknown = {},
  ): Record<string, string> {
    if (!Number.isSafeInteger(actorId) || actorId <= 0) {
      throw new Error('A valid authenticated admin actor ID is required');
    }

    if (!requestPath.startsWith('/') || requestPath.startsWith('//')) {
      throw new Error('Signed API path must be an absolute local path');
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomBytes(24).toString('hex');
    const bodyHash = createHash('sha256')
      .update(JSON.stringify(body ?? {}), 'utf8')
      .digest('hex');

    const canonical = [
      String(actorId),
      timestamp,
      nonce,
      method.toUpperCase(),
      requestPath,
      bodyHash,
    ].join('\n');

    const signature = createHmac('sha256', this.actorHmacSecret)
      .update(canonical, 'utf8')
      .digest('hex');

    return {
      ...this.buildHeaders(),
      'x-admin-actor-id': String(actorId),
      'x-admin-timestamp': timestamp,
      'x-admin-nonce': nonce,
      'x-admin-signature': signature,
    };
  }

  async signedGet<T = any>(
    actorId: number,
    path: string,
  ): Promise<T> {
    const { data } = await firstValueFrom(
      this.httpService.get<T>(`${this.baseUrl}${path}`, {
        headers: this.signedHeaders(actorId, 'GET', path),
      }),
    );
    return data;
  }

  async signedPost<T = any>(
    actorId: number,
    path: string,
    body: Record<string, unknown> = {},
  ): Promise<T> {
    const normalizedBody = body ?? {};
    const { data } = await firstValueFrom(
      this.httpService.post<T>(
        `${this.baseUrl}${path}`,
        normalizedBody,
        {
          headers: this.signedHeaders(
            actorId,
            'POST',
            path,
            normalizedBody,
          ),
        },
      ),
    );
    return data;
  }

  async postMultipartAsAdmin<T = any>(
    path: string,
    body: any,
    actorId: number,
  ): Promise<T> {
    const headers = {
      ...this.signedHeaders(actorId, 'POST', path, {}),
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

  async signedGetStream(
    actorId: number,
    path: string,
  ): Promise<Readable> {
    const { data } = await firstValueFrom(
      this.httpService.get<Readable>(`${this.baseUrl}${path}`, {
        headers: this.signedHeaders(actorId, 'GET', path),
        responseType: 'stream',
      }),
    );
    return data;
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
