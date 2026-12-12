import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { AuthService } from '../auth.service';

function getGoogleConfig(configService: ConfigService) {
  const clientId = configService.get<string>('GOOGLE_CLIENT_ID');
  const clientSecret = configService.get<string>('GOOGLE_CLIENT_SECRET');
  const callbackURL = configService.get<string>('GOOGLE_CALLBACK_URL');
  return { clientId, clientSecret, callbackURL };
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  private readonly logger = new Logger(GoogleStrategy.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    const { clientId, clientSecret, callbackURL } = getGoogleConfig(configService);
    super({
      clientID: clientId || 'placeholder',
      clientSecret: clientSecret || 'placeholder',
      callbackURL: callbackURL || 'http://localhost:3001/auth/google/callback',
      scope: ['email', 'profile'],
    });
    if (!clientId || !clientSecret) {
      this.logger.warn('Google OAuth not configured - using placeholder credentials');
    }
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ) {
    const { name, emails, photos } = profile;
    const user = {
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      avatar: photos[0]?.value,
      googleId: profile.id,
    };
    const result = await this.authService.validateGoogleUser(user);
    done(null, result);
  }
}
