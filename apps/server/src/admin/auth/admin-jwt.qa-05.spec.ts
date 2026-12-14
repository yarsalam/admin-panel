import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtStrategy } from './strategies/jwt.strategy';

describe('QA-05 ADM-001 — JWT validation', () => {
  const secret = 'qa-admin-jwt-secret-at-least-32-characters';
  let strategy: JwtStrategy;
  let jwt: JwtService;
  let repository: any;

  beforeEach(() => {
    repository = {
      findOne: jest.fn(),
    };

    jwt = new JwtService({ secret });

    strategy = new JwtStrategy(
      {
        getOrThrow: jest.fn().mockReturnValue(secret),
      } as any,
      repository,
    );
  });

  it('accepts a valid token for an active admin', async () => {
    const user = {
      id: 7,
      email: 'admin@example.com',
      role: 'superadmin',
      permissions: ['admin.read'],
      isActive: true,
    };

    repository.findOne.mockResolvedValue(user);

    const token = jwt.sign({
      sub: 7,
      email: user.email,
    });

    const payload = jwt.verify(token);

    await expect(strategy.validate(payload as any)).resolves.toEqual({
      id: 7,
      email: user.email,
      role: 'superadmin',
      permissions: ['admin.read'],
    });

    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: 7, isActive: true },
    });
  });

  it('rejects an inactive or missing admin', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(
      strategy.validate({ sub: 8, email: 'inactive@example.com' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an expired JWT', () => {
    const token = jwt.sign(
      { sub: 7, email: 'admin@example.com' },
      { expiresIn: -1 },
    );

    expect(() => jwt.verify(token)).toThrow();
  });

  it('rejects a token signed with another secret', () => {
    const foreignJwt = new JwtService({
      secret: 'different-secret-at-least-32-characters',
    });

    const token = foreignJwt.sign({
      sub: 7,
      email: 'admin@example.com',
    });

    expect(() => jwt.verify(token)).toThrow();
  });
});
