import { ReportsController } from './reports.controller';
import { ReportsService } from '../services/reports.service';
import { JwtAuthGuard } from '../../admin/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../admin/common/guards/permissions.guard';
import { PERMISSIONS_KEY } from '../../admin/common/decorators/roles.decorator';
import { BadRequestException } from '@nestjs/common';

describe('QA-05 ADM-004 — Safety reports controller', () => {
  let controller: ReportsController;
  let service: any;

  const actor = { user: { id: 7 } } as any;
  const action = { reason: 'Reviewed by admin', operationId: 'op-123' };

  beforeEach(() => {
    service = {
      getReports: jest.fn().mockResolvedValue([]),
      confirmReport: jest.fn().mockResolvedValue({ success: true }),
      rejectReport: jest.fn().mockResolvedValue({ success: true }),
      blockUser: jest.fn().mockResolvedValue({ success: true }),
      extendBlock: jest.fn().mockResolvedValue({ success: true }),
      makeBlockIndefinite: jest.fn().mockResolvedValue({ success: true }),
      revokeBlock: jest.fn().mockResolvedValue({ success: true }),
    };
    controller = new ReportsController(service as ReportsService);
  });

  it('requires JWT authentication at controller level', () => {
    expect(Reflect.getMetadata('__guards__', ReportsController))
      .toContain(JwtAuthGuard);
  });

  it('requires view_safety_panel to list reports', () => {
    const handler = ReportsController.prototype.getAll;
    expect(Reflect.getMetadata(PERMISSIONS_KEY, handler))
      .toEqual(['view_safety_panel']);
    expect(Reflect.getMetadata('__guards__', handler))
      .toContain(PermissionsGuard);
  });

  it.each([
    ['confirm', ReportsController.prototype.confirm],
    ['reject', ReportsController.prototype.reject],
    ['blockUser', ReportsController.prototype.blockUser],
    ['extendBlock', ReportsController.prototype.extendBlock],
    ['makeBlockIndefinite', ReportsController.prototype.makeBlockIndefinite],
    ['revokeBlock', ReportsController.prototype.revokeBlock],
  ])('requires moderate_reports for %s', (_name, handler) => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, handler))
      .toEqual(['moderate_reports']);
    expect(Reflect.getMetadata('__guards__', handler))
      .toContain(PermissionsGuard);
  });

  it('forwards report listing', async () => {
    await controller.getAll('PENDING');
    expect(service.getReports).toHaveBeenCalledWith('PENDING');
  });

  it('forwards confirmation and rejection with JWT actor and action body', async () => {
    await controller.confirm(11, actor, action);
    await controller.reject(12, actor, action);

    expect(service.confirmReport).toHaveBeenCalledWith(11, 7, action);
    expect(service.rejectReport).toHaveBeenCalledWith(12, 7, action);
  });

  it('rejects confirmation and rejection without a valid action body', () => {
    expect(() => controller.confirm(11, actor, {} as any))
      .toThrow(BadRequestException);
    expect(() => controller.reject(12, actor, action))
      .not.toThrow();
  });

  it('forwards report block with an explicit finite or indefinite end', async () => {
    const indefinite = { ...action, endsAt: null };
    await controller.blockUser(13, actor, indefinite);

    expect(service.blockUser).toHaveBeenCalledWith(13, 7, indefinite);
  });

  it('rejects report block when endsAt is omitted or invalid', () => {
    expect(() => controller.blockUser(13, actor, action as any))
      .toThrow(BadRequestException);
    expect(() => controller.blockUser(
      13, actor, { ...action, endsAt: 'invalid' },
    )).toThrow(BadRequestException);
  });

  it('forwards extension with actor and explicit new end date', async () => {
    const body = { ...action, newEndsAt: '2030-01-01T00:00:00.000Z' };
    await controller.extendBlock(21, actor, body);
    expect(service.extendBlock).toHaveBeenCalledWith(21, 7, body);
  });

  it('rejects invalid extension dates', () => {
    expect(() => controller.extendBlock(
      21, actor, { ...action, newEndsAt: 'invalid' },
    )).toThrow(BadRequestException);
  });

  it('forwards indefinite conversion and revocation', async () => {
    await controller.makeBlockIndefinite(21, actor, action);
    await controller.revokeBlock(21, actor, action);

    expect(service.makeBlockIndefinite).toHaveBeenCalledWith(21, 7, action);
    expect(service.revokeBlock).toHaveBeenCalledWith(21, 7, action);
  });

  it('rejects missing or invalid authenticated actors', () => {
    expect(() => controller.confirm(11, { user: {} } as any, action))
      .toThrow('Authenticated admin actor is required');
    expect(() => controller.revokeBlock(
      21, { user: { id: '7' } } as any, action,
    )).toThrow('Authenticated admin actor is required');
  });

  it('rejects missing reason or operationId', () => {
    expect(() => controller.makeBlockIndefinite(
      21, actor, { reason: ' ', operationId: 'op-1' },
    )).toThrow(BadRequestException);
    expect(() => controller.revokeBlock(
      21, actor, { reason: 'valid', operationId: '' },
    )).toThrow(BadRequestException);
  });
});
