import * as bcrypt from 'bcrypt';
import { UnauthorizedException } from '@nestjs/common';
import { AdminAuthService } from './auth.service';

describe('QA-05 ADM-001 — Admin login validation', () => {
  let service: AdminAuthService;
  let repository: any;

  beforeEach(() => {
    repository = {
      findOne: jest.fn(),
    };

    service = new AdminAuthService(
      repository,
      { sign: jest.fn() } as any,
      { get: jest.fn() } as any,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it('accepts valid credentials', async () => {
    const user = {
      id: 7,
      email: 'admin@example.com',
      passwordHash: 'stored-hash',
      isActive: true,
      isVerified: true,
      role: 'superadmin',
    };
    repository.findOne.mockResolvedValue(user);
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

    await expect(
      service.validateUser('admin@example.com', 'correct-password'),
    ).resolves.toBe(user);

    expect(bcrypt.compare).toHaveBeenCalledWith(
      'correct-password',
      'stored-hash',
    );
  });

  it('rejects an incorrect password', async () => {
    repository.findOne.mockResolvedValue({
      passwordHash: 'stored-hash',
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

    await expect(
      service.validateUser('admin@example.com', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an unknown email without comparing passwords', async () => {
    repository.findOne.mockResolvedValue(null);
    const compare = jest.spyOn(bcrypt, 'compare');

    await expect(
      service.validateUser('missing@example.com', 'any-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(compare).not.toHaveBeenCalled();
  });

  it('rejects an account without a password hash', async () => {
    repository.findOne.mockResolvedValue({
      id: 8,
      email: 'setup@example.com',
      passwordHash: null,
    });
    const compare = jest.spyOn(bcrypt, 'compare');

    await expect(
      service.validateUser('setup@example.com', 'any-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(compare).not.toHaveBeenCalled();
  });

  it('rejects an inactive account before comparing its password', async () => {
    const inactiveUser = {
      id: 9,
      email: 'inactive@example.com',
      passwordHash: 'stored-hash',
      isActive: false,
      isVerified: false,
      role: 'admin',
    };
    repository.findOne.mockResolvedValue(inactiveUser);
    const compare = jest.spyOn(bcrypt, 'compare');

    await expect(
      service.validateUser('inactive@example.com', 'correct-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(compare).not.toHaveBeenCalled();
  });
});
