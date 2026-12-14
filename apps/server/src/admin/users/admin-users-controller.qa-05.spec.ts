import { NotFoundException } from '@nestjs/common';
import { AdminUsersController } from './users.controller';

describe('QA-05 ADM-003 — Admin users controller safe responses', () => {
  let controller: AdminUsersController;
  let service: any;
  let repo: any;

  const makeUser = () => ({
    id: 7,
    email: 'admin@example.com',
    role: 'marketing',
    permissions: ['view_growth_panel'],
    isActive: true,
    isVerified: true,
    createdAt: new Date('2026-12-01T10:00:00Z'),
    passwordHash: 'SYNTHETIC_HASH_MUST_NOT_LEAK',
    setupToken: 'SYNTHETIC_SETUP_TOKEN_MUST_NOT_LEAK',
  });

  beforeEach(() => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
    };
    repo = {
      findOne: jest.fn(),
      save: jest.fn(async (user) => user),
    };
    controller = new AdminUsersController(service, repo);
  });

  it('updates a user but returns only the approved response fields', async () => {
    const user = makeUser();
    repo.findOne.mockResolvedValue(user);

    const result = await controller.update(7, {
      role: 'support',
      permissions: ['view_safety_panel'],
    });

    expect(user.role).toBe('support');
    expect(user.permissions).toEqual(['view_safety_panel']);
    expect(result).toEqual({
      id: 7,
      email: 'admin@example.com',
      role: 'support',
      permissions: ['view_safety_panel'],
      isActive: true,
      createdAt: user.createdAt,
    });
    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('setupToken');
  });

  it('deactivates a user but does not return credential or setup secrets', async () => {
    const user = makeUser();
    repo.findOne.mockResolvedValue(user);

    const result = await controller.deactivate(7);

    expect(user.isActive).toBe(false);
    expect(result).toEqual({
      id: 7,
      email: 'admin@example.com',
      role: 'marketing',
      permissions: ['view_growth_panel'],
      isActive: false,
      createdAt: user.createdAt,
    });
    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('setupToken');
  });

  it('returns NotFound when updating an unknown admin', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(controller.update(999, { role: 'support' }))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('returns NotFound when deactivating an unknown admin', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(controller.deactivate(999))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });
});
