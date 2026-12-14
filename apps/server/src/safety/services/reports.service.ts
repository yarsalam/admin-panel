import { Injectable } from '@nestjs/common';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

const REPORTS_API_PATH = '/admin-api/safety/reports';

export interface ReportAdminActionBody {
  [key: string]: unknown;
  reason: string;
  operationId: string;
}

export interface ReportBlockCreateBody extends ReportAdminActionBody {
  endsAt: string | null;
}

export interface ReportBlockExtendBody extends ReportAdminActionBody {
  newEndsAt: string;
}

@Injectable()
export class ReportsService {
  constructor(private userApi: UserApiClientService) {}

  async getReports(status?: string) {
    return this.userApi.get(
      REPORTS_API_PATH,
      status ? { status } : {},
    );
  }

  async confirmReport(
    reportId: number,
    actorId: number,
    body: ReportAdminActionBody,
  ) {
    return this.userApi.signedPost(
      actorId,
      `${REPORTS_API_PATH}/${reportId}/confirm`,
      body,
    );
  }

  async rejectReport(
    reportId: number,
    actorId: number,
    body: ReportAdminActionBody,
  ) {
    return this.userApi.signedPost(
      actorId,
      `${REPORTS_API_PATH}/${reportId}/reject`,
      body,
    );
  }

  async blockUser(
    reportId: number,
    actorId: number,
    body: ReportBlockCreateBody,
  ) {
    return this.userApi.signedPost(
      actorId,
      `${REPORTS_API_PATH}/${reportId}/block`,
      body,
    );
  }

  async extendBlock(
    blockId: number,
    actorId: number,
    body: ReportBlockExtendBody,
  ) {
    return this.userApi.signedPost(
      actorId,
      `${REPORTS_API_PATH}/blocks/${blockId}/extend`,
      body,
    );
  }

  async makeBlockIndefinite(
    blockId: number,
    actorId: number,
    body: ReportAdminActionBody,
  ) {
    return this.userApi.signedPost(
      actorId,
      `${REPORTS_API_PATH}/blocks/${blockId}/indefinite`,
      body,
    );
  }

  async revokeBlock(
    blockId: number,
    actorId: number,
    body: ReportAdminActionBody,
  ) {
    return this.userApi.signedPost(
      actorId,
      `${REPORTS_API_PATH}/blocks/${blockId}/revoke`,
      body,
    );
  }
}
