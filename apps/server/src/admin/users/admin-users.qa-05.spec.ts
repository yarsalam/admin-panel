import { ConflictException } from '@nestjs/common';
import { AdminUsersService } from './users.service';

describe('QA-05 ADM-003 — Admin users service', () => {
  let service: AdminUsersService;
  let repo: any;
  let jwt: any;
  let mail: any;

  beforeEach(() => {
    repo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: 12, ...data })),
      save: jest.fn(async (user) => user),
      find: jest.fn(),
    };

    jwt = {
      sign: jest.fn(() => 'setup-token'),
    };

    mail = {
      sendSetupEmail: jest.fn().mockResolvedValue(undefined),
    };

    service = new AdminUsersService(repo, jwt, mail);
  });

  it('rejects creating a user when the email already exists', async () => {
    repo.findOne.mockResolvedValue({ id: 1, email: 'admin@example.com' });

    await expect(
      service.create({
        email: 'admin@example.com',
        role: 'marketing',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(repo.save).not.toHaveBeenCalled();
    expect(mail.sendSetupEmail).not.toHaveBeenCalled();
  });

  it('creates a new user inactive and unverified with a setup token', async () => {
    repo.findOne.mockResolvedValue(null);

    await service.create({
      email: 'new@example.com',
      role: 'marketing',
      permissions: ['campaigns.read'],
    });

    expect(jwt.sign).toHaveBeenCalledWith(
      { email: 'new@example.com', purpose: 'setup' },
      { expiresIn: '24h' },
    );

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'new@example.com',
        role: 'marketing',
        permissions: ['campaigns.read'],
        isActive: false,
        isVerified: false,
        setupToken: 'setup-token',
      }),
    );

    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(mail.sendSetupEmail).toHaveBeenCalledWith(
      'new@example.com',
      'setup-token',
    );
  });

  it('defaults permissions to an empty array when none are supplied', async () => {
    repo.findOne.mockResolvedValue(null);

    await service.create({
      email: 'new@example.com',
      role: 'support',
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ permissions: [] }),
    );
  });

  it('returns only the configured non-sensitive user fields', async () => {
    const users = [
      {
        id: 12,
        email: 'admin@example.com',
        role: 'marketing',
        isActive: true,
        createdAt: new Date('2026-12-01T10:00:00Z'),
      },
    ];
    repo.find.mockResolvedValue(users);

    await expect(service.findAll()).resolves.toEqual(users);

    expect(repo.find).toHaveBeenCalledWith({
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  });
});
