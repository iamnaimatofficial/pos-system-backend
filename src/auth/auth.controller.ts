import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  UseGuards,
  HttpCode,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Response, Request } from 'express';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
  ) {
    const user = await this.authService.validateUser(
      dto.identifier,
      dto.password,
    );
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const session = await this.authService.createSession(user._id.toString(), {
      ip: req.ip,
      userAgent: req.headers['user-agent'] as string,
    });

    // set refresh token cookie
    res.cookie('refreshToken', session.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth/refresh',
      maxAge: session.expiresAt.getTime() - Date.now(),
    });

    return {
      access_token: session.accessToken,
      user: { id: user._id, email: user.email },
    };
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const incoming = req.cookies?.refreshToken;
    if (!incoming) throw new UnauthorizedException('No refresh token');

    const newSession = await this.authService.rotateRefreshToken(
      incoming,
      req.ip,
      req.headers['user-agent'] as string,
    );

    // set new cookie (rotated)
    res.cookie('refreshToken', newSession.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth/refresh',
      maxAge: newSession.expiresAt.getTime() - Date.now(),
    });

    return { access_token: newSession.accessToken };
  }

  @Post('logout')
  async logout(
    @Body() body: { jti: string; userId: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    // require authentication guard in real API
    await this.authService.signOut(body.userId, body.jti);
    // clear cookie
    res.clearCookie('refreshToken', { path: '/auth/refresh' });
    return { ok: true };
  }
}
