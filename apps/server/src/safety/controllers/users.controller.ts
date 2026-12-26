import {
  Controller,
  BadRequestException,
  Req,
  Get,
  Post,
  Param,
  UseGuards,
  Body,
  UploadedFiles,
  UseInterceptors,
  ParseIntPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { UsersService } from '../services/users.service';
import { FileFieldsInterceptor } from '@nestjs/platform-express';

@Controller('safety/users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id/profile') getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getProfile(id);
  }
  @Get(':id/activity') getActivity(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getActivity(id);
  }
  @Get(':id/financial') getFinancial(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getFinancial(id);
  }
  @Get(':id/reports') getReports(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getReports(id);
  }
  @Get(':id/moderation-logs') getModerationLogs(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.getModerationLogs(id);
  }
  @Get(':id/ai-advice') getAiAdvice(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getAiAssistantAdvice(id);
  }

  @Post(':id/re-analyze')
  reAnalyze(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { bio: string; messages: string[] },
  ) {
    return this.usersService.reAnalyzeUser(id, body.bio, body.messages);
  }

  @Get(':id/verification')
  getVerificationStatus(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getVerificationStatus(id);
  }

  @Post(':id/verify-face')
  @UseInterceptors(
    FileFieldsInterceptor(
      [{ name: 'selfie', maxCount: 1 }],
      {
        limits: { fileSize: 5 * 1024 * 1024, files: 1 },
        fileFilter: (_request, file, callback) => {
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
            return callback(new BadRequestException('Unsupported image type'), false);
          }
          callback(null, true);
        },
      },
    ),
  )
  verifyFace(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles()
    files: {
      selfie?: Express.Multer.File[];
    },
    @Req() request: { user?: { id?: number } },
  ) {
    const selfie = files?.selfie?.[0];
    if (!selfie?.buffer?.length) {
      throw new BadRequestException('A selfie image is required');
    }
    const adminId = Number(request.user?.id);
    if (!Number.isSafeInteger(adminId) || adminId <= 0) {
      throw new BadRequestException('Authenticated admin identity is missing');
    }
    return this.usersService.verifyFace(id, selfie.buffer, adminId);
  }
}
