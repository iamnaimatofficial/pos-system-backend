import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private readonly jwtAccessExp: string;
  private readonly jwtRefreshExp: string;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.jwtAccessExp = this.configService.get<string>('jwt.accessExp', '1h');
    this.jwtRefreshExp = this.configService.get<string>(
      'jwt.refreshExp',
      '30d',
    );
  }

  // Validate credentials
  async validateUser(identifier: string, password: string) {
    const user = await this.usersService.findOneByIdentifier(identifier);
    if (!user) return null;
    if (!user.isActive) return null;

    // 3. Verify Password
    const isMatch = await argon2.verify(user.passwordHash, password);
    if (!isMatch) {
      return null;
    }

    const { passwordHash, ...safeUser } = user;
    return safeUser;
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
