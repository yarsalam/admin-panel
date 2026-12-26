import { Injectable } from '@nestjs/common';
import { UserApiClientService } from '../../admin/common/api-client/user-api-client.service';

@Injectable()
export class UsersService {
  constructor(private userApi: UserApiClientService) {}

  getProfile(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/profile`);
  }
  getImages(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/images`);
  }
  getActivity(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/activity`);
  }
  getFinancial(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/financial`);
  }
  getReports(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/reports`);
  }
  getModerationLogs(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/moderation-logs`);
  }
  getAiAssistantAdvice(userId: number) {
    return this.userApi
      .get(`/admin-api/safety/users/${userId}/ai-advice`);
  }
  reAnalyzeUser(userId: number, bio: string, messages: string[]) {
    return this.userApi.post(
      `/admin-api/safety/users/${userId}/re-analyze`,
      { bio, messages },
    );
  }

  getVerificationStatus(userId: number) {
    return this.userApi.get(`/admin-api/verification/${userId}/status`);
  }

  async verifyFace(userId: number, selfieBuffer: Buffer, adminId: number) {
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('selfie', selfieBuffer, 'selfie.jpg', {
      contentType: 'image/jpeg',
    });
    return this.userApi.postMultipartAsAdmin(
      `/admin-api/verification/${userId}/re-verify`,
      form,
      adminId,
    );
  }
}
