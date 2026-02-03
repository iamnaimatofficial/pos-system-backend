import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { readFileSync } from 'fs';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: async () => {
        const privateKeyBase64 = process.env.JWT_PRIVATE_KEY_BASE64!;
        const publicKeyBase64 = process.env.JWT_PUBLIC_KEY_BASE64!;
        const privateKey = Buffer.from(privateKeyBase64, 'base64').toString(
          'utf8',
        );
        const publicKey = Buffer.from(publicKeyBase64, 'base64').toString(
          'utf8',
        );

        return {
          privateKey,
          publicKey,
          signOptions: {
            algorithm: 'RS256',
            issuer: process.env.JWT_ISSUER,
            audience: process.env.JWT_AUDIENCE,
          },
        };
      },
    }),
  ],
  providers: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
