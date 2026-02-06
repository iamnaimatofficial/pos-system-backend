import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import * as argon2 from 'argon2';

@Injectable()
export class LocalAuthGuard implements CanActivate {
  constructor(private readonly usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      throw new UnauthorizedException('Identifier and password are required');
    }

    // 1. Fetch User
    const user = await this.usersService.findOneByIdentifier(identifier);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 2. CHECK FOR INACTIVE STATUS SPECIFICALLY
    if (!user.isActive) {
      throw new ForbiddenException(
        'Your account is deactivated. Please contact support.',
      );
    }

    // 3. Verify Password
    const isMatch = await argon2.verify(user.passwordHash, password);
    if (!isMatch) {
      await this.usersService.incrementFailedAttempts(String(user._id));
      throw new UnauthorizedException('Invalid credentials');
    }
    // 4. Cleanup & Attach
    await this.usersService.resetFailedAttempts(String(user._id));

    const { passwordHash, sessions, ...safeUser } = user;
    req.user = safeUser; // Now the Controller can access 'req.user'

    return true;
  }
}
