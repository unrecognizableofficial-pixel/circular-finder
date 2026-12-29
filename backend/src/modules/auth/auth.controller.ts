import { Body, Controller, Get, Param, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { CurrentUser } from "@/common/decorators/current-user.decorator";
import { JwtAuthGuard } from "@/common/guards/jwt-auth.guard";
import type { RequestUser } from "@/common/interfaces/request-user.interface";
import { AuthService } from "@/modules/auth/auth.service";
import { ForgotPasswordDto } from "@/modules/auth/dto/forgot-password.dto";
import { LoginDto } from "@/modules/auth/dto/login.dto";
import { RefreshTokenDto } from "@/modules/auth/dto/refresh-token.dto";
import { RegisterDto } from "@/modules/auth/dto/register.dto";
import { ResetPasswordDto } from "@/modules/auth/dto/reset-password.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post("refresh")
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Post("forgot-password")
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post("reset-password")
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Get("verify-email/:token")
  verifyEmail(@Param("token") token: string) {
    return this.authService.verifyEmail(token);
  }

  @Get("oauth/:provider")
  async oauthStart(@Param("provider") provider: string, @Res() response: Response) {
    try {
      const start = await this.authService.startOAuth(provider);
      response.cookie(start.cookieName, start.state, {
        httpOnly: true,
        secure: start.cookieSecure,
        sameSite: start.cookieSameSite,
        maxAge: 10 * 60 * 1000,
        path: start.cookiePath
      });
      response.redirect(start.authorizationUrl);
    } catch {
      response.redirect(this.authService.oauthReturnUrl({ error: "oauth_not_configured" }));
    }
  }

  @Get("oauth/:provider/callback")
  async oauthGetCallback(
    @Param("provider") provider: string,
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") providerError: string | undefined,
    @Req() request: Request,
    @Res() response: Response
  ) {
    await this.finishOAuthCallback(provider, code, state, providerError, undefined, request, response);
  }

  @Post("oauth/:provider/callback")
  async oauthPostCallback(
    @Param("provider") provider: string,
    @Body() body: { code?: string; state?: string; error?: string; user?: string },
    @Req() request: Request,
    @Res() response: Response
  ) {
    await this.finishOAuthCallback(provider, body.code, body.state, body.error, body.user, request, response);
  }

  @Post("oauth/exchange")
  oauthExchange(@Body() body: { code?: string }) {
    return this.authService.exchangeOAuthCode(body.code ?? "");
  }

  @Get("oauth-config/:provider")
  oauthBootstrap(@Param("provider") provider: string) {
    return this.authService.getOAuthBootstrap(provider);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post("logout")
  logout(@CurrentUser() user: RequestUser) {
    return this.authService.logout(user);
  }

  private async finishOAuthCallback(
    provider: string,
    code: string | undefined,
    state: string | undefined,
    providerError: string | undefined,
    appleUser: string | undefined,
    request: Request,
    response: Response
  ) {
    try {
      const cookieName = this.authService.oauthStateCookieName(provider);
      const cookiePath = this.authService.oauthStateCookiePath(provider);
      const stateCookie = request.cookies?.[cookieName] as string | undefined;
      response.clearCookie(cookieName, {
        httpOnly: true,
        secure: this.authService.oauthCookieSecure(),
        sameSite: this.authService.oauthCookieSameSite(provider),
        path: cookiePath
      });

      if (providerError) {
        const cancelled = state && stateCookie && state === stateCookie;
        response.redirect(this.authService.oauthReturnUrl({ error: cancelled ? "sign_in_cancelled" : "oauth_state_invalid" }));
        return;
      }

      const handoffCode = await this.authService.completeOAuthCallback(provider, code ?? "", state ?? "", stateCookie, appleUser);
      response.redirect(this.authService.oauthReturnUrl({ code: handoffCode }));
    } catch {
      response.redirect(this.authService.oauthReturnUrl({ error: "oauth_sign_in_failed" }));
    }
  }
}
