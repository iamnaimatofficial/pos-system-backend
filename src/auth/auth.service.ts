import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';
import { randomToken, sha256 } from '../common/security/crypto';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // Validate credentials
  async validateUser(identifier: string, plainPassword: string) {
    const user = await this.usersService.findOneByIdentifier(identifier);
    if (!user) return null;
    if (!user.isActive) return null;

    const userId = String(user._id);
    const ok = await argon2.verify(user.passwordHash, plainPassword);
    if (!ok) {
      await this.usersService.incrementFailedAttempts(userId);
      return null;
    }

    await this.usersService.resetFailedAttempts(userId);
    const { passwordHash, sessions, ...safeUser } = user.toObject();
    return safeUser;
  }

  // Create tokens and persist refresh token metadata
  async createSession(
    userId: string,
    options: { ip?: string; userAgent?: string },
  ) {
    const jti = uuidv4();
    const refreshPlain = randomToken(32); // raw token to deliver to client
    const refreshHash = sha256(refreshPlain);

    const payload = {
      sub: userId,
      jti,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      algorithm: 'RS256',
      expiresIn: process.env.JWT_ACCESS_EXPIRATION || '15m',
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
      jwtid: jti,
    });

    const refreshToken = await this.jwtService.signAsync(
      { ...payload, type: 'refresh' },
      {
        algorithm: 'RS256',
        expiresIn: process.env.JWT_REFRESH_EXPIRATION || '30d',
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
        jwtid: jti,
      },
    );

    // Persist session with hashed refresh token
    const expiresAt = new Date(
      Date.now() +
        this.parseExpiry(process.env.JWT_REFRESH_EXPIRATION || '30d'),
    );
    await this.usersService.addSession(userId, {
      jti,
      refreshTokenHash: refreshHash,
      expiresAt,
      createdAt: new Date(),
      ip: options.ip,
      userAgent: options.userAgent,
    });

    return { accessToken, refreshToken, jti, expiresAt };
  }

  // Helper to parse expiry strings like '15m' '30d'
  private parseExpiry(exp: string): number {
    // naive parser: supports m (minutes), h, d
    const match = exp.match(/^(\d+)([mhd])$/);
    if (!match) return 1000 * 60 * 60 * 24 * 30;
    const val = parseInt(match[1], 10);
    const unit = match[2];
    if (unit === 'm') return val * 60 * 1000;
    if (unit === 'h') return val * 60 * 60 * 1000;
    return val * 24 * 60 * 60 * 1000;
  }

  // Rotate refresh token: validate incoming refresh token, issue new tokens, mark old session
  async rotateRefreshToken(
    incomingRawRefreshToken: string,
    ip?: string,
    userAgent?: string,
  ) {
    // First, verify token signature and extract jti & sub
    let decoded: any;
    try {
      decoded = await this.jwtService.verifyAsync(incomingRawRefreshToken, {
        audience: process.env.JWT_AUDIENCE,
        issuer: process.env.JWT_ISSUER,
        algorithms: ['RS256'],
      });
    } catch (e) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const { sub: userId, jti } = decoded;
    const user = await this.usersService.findOne(userId);
    if (!user) throw new UnauthorizedException('User not found');

    // Find session by jti
    const session = (user.sessions as unknown as any[])?.find(
      (s) => s.jti === jti,
    );
    if (!session) {
      // token reuse detected (someone used a token that was never issued or already rotated)
      await this.usersService.revokeAllSessions(userId);
      throw new ForbiddenException(
        'Refresh token reuse detected — all sessions revoked',
      );
    }
    if (session.revoked) {
      await this.usersService.revokeAllSessions(userId);
      throw new ForbiddenException('Refresh token has been revoked');
    }

    // Compare hash of incoming raw token
    const incomingHash = sha256(incomingRawRefreshToken);
    if (incomingHash !== session.refreshTokenHash) {
      // reuse or tampered token
      await this.usersService.revokeAllSessions(userId);
      throw new ForbiddenException('Refresh token reuse or tampering detected');
    }

    // OK: rotate: remove or mark old session as revoked, create new session
    await this.usersService.revokeSession(userId, jti);
    const newSession = await this.createSession(userId, { ip, userAgent });
    return newSession;
  }

  async signOut(userId: string, jti: string) {
    await this.usersService.revokeSession(userId, jti);
  }

  // SignUp example (validate uniqueness in UsersService)
  async signUp(createDto: any) {
    // delegate creation to usersService
    const created = await this.usersService.create({
      ...createDto,
      passwordHash: await argon2.hash(createDto.password),
    });
    // Optionally auto sign-in or require verification
    return created;
  }
}
