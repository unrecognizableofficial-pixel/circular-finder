import bcrypt from "bcrypt";
import { createHash, createPublicKey, randomBytes, sign as signJwt, timingSafeEqual, verify as verifyJwtSignature } from "node:crypto";
import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { AccountStatus, RoleKey, SessionStatus } from "@prisma/client";
import { PrismaService } from "@/prisma/prisma.service";
import type { RequestUser } from "@/common/interfaces/request-user.interface";
import { parseRoleKey } from "@/common/utils/role-key.util";
import { LoginDto } from "@/modules/auth/dto/login.dto";
import { RefreshTokenDto } from "@/modules/auth/dto/refresh-token.dto";
import { RegisterDto } from "@/modules/auth/dto/register.dto";
import { ForgotPasswordDto } from "@/modules/auth/dto/forgot-password.dto";
import { ResetPasswordDto } from "@/modules/auth/dto/reset-password.dto";

type JwtTtl = `${number}${"s" | "m" | "h" | "d"}`;
export type OAuthProvider = "google" | "apple" | "facebook";

type OAuthState = {
  purpose: "oauth-state";
  provider: OAuthProvider;
  nonce: string;
};

type OAuthIdentity = {
  subject: string;
  email?: string;
  emailVerified: boolean;
  fullName?: string;
};

type ProviderTokenResponse = {
  access_token?: string;
  id_token?: string;
  error?: string;
};

type OAuthJwtClaims = {
  iss?: string;
  sub?: string;
  aud?: string | string[];
  exp?: number;
  nonce?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
};

type OAuthJwk = {
  kty: string;
  kid?: string;
  alg?: string;
  use?: string;
  [key: string]: string | undefined;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      throw new BadRequestException("An account already exists for this email.");
    }

    const roleKey = (dto.roleKey ? parseRoleKey(dto.roleKey) : null) ?? RoleKey.STANDARD_USER;
    const role = await this.prisma.role.findUnique({
      where: { key: roleKey },
      include: { permissions: { include: { permission: true } } }
    });

    if (!role) {
      throw new BadRequestException("The requested role is not available.");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email.toLowerCase(),
        passwordHash,
        roleId: role.id,
        profile: {
          create: {
            handle: dto.email.split("@")[0].replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase(),
            displayName: dto.fullName,
            bio: "Circular Finder member",
            impactPoints: 100
          }
        }
      }
    });

    const session = await this.createSession(user.id, "register");
    const permissions = role.permissions.map((entry) => entry.permission.key);
    const tokens = await this.signTokens({
      sub: user.id,
      email: user.email,
      role: role.key,
      permissions,
      sessionId: session.id
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: role.key
      },
      ...tokens
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true
              }
            }
          }
        }
      }
    });

    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    if (user.status === AccountStatus.SUSPENDED || user.status === AccountStatus.REMOVED) {
      throw new UnauthorizedException("This account cannot access Circular Finder right now.");
    }

    const session = await this.createSession(user.id, "login");
    const permissions = user.role.permissions.map((entry) => entry.permission.key);
    const tokens = await this.signTokens({
      sub: user.id,
      email: user.email,
      role: user.role.key,
      permissions,
      sessionId: session.id
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date()
      }
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role.key
      },
      ...tokens
    };
  }

  async refresh(dto: RefreshTokenDto) {
    const payload = await this.jwtService.verifyAsync<{ sub: string; sid: string; role: RoleKey; email: string; permissions: string[] }>(
      dto.refreshToken,
      { secret: this.configService.getOrThrow<string>("auth.refreshSecret") }
    );

    const session = await this.prisma.session.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null
      }
    });

    if (!session) {
      throw new UnauthorizedException("Session revoked.");
    }

    await this.prisma.session.update({
      where: { id: session.id },
      data: { lastActiveAt: new Date() }
    });

    return this.signTokens({
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      permissions: payload.permissions,
      sessionId: session.id
    });
  }

  async logout(user: RequestUser) {
    if (!user.sessionId) {
      return { success: true };
    }

    await this.prisma.session.updateMany({
      where: {
        id: user.sessionId,
        userId: user.sub
      },
      data: {
        revokedAt: new Date(),
        status: SessionStatus.REVOKED
      }
    });

    return { success: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    return {
      accepted: true,
      email: dto.email.toLowerCase(),
      message: "Password reset queued. Wire this to your email provider in production."
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user) {
      throw new BadRequestException("No account found for this email.");
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(dto.newPassword, 10)
      }
    });

    return {
      success: true,
      message: "Password updated."
    };
  }

  async verifyEmail(token: string) {
    if (!token) {
      throw new BadRequestException("Verification token missing.");
    }

    return {
      success: true,
      message: "Email verification flow is ready for token validation integration."
    };
  }

  getOAuthBootstrap(providerValue: string) {
    const provider = this.parseOAuthProvider(providerValue);
    const configured = this.isOAuthConfigured(provider);
    return {
      provider,
      url: `${this.oauthPublicApiUrl()}/auth/oauth/${provider}`,
      configured,
      message: configured ? `${provider} sign-in is configured.` : `${provider} sign-in needs provider credentials.`
    };
  }

  async startOAuth(providerValue: string) {
    const provider = this.parseOAuthProvider(providerValue);
    const clientId = this.oauthClientId(provider);
    if (!this.isOAuthConfigured(provider)) {
      throw new BadRequestException(`${provider} sign-in is not configured.`);
    }

    const callbackUrl = this.oauthCallbackUrl(provider);
    if (provider === "apple" && !callbackUrl.startsWith("https://")) {
      throw new BadRequestException("Sign in with Apple requires an HTTPS callback URL.");
    }

    const nonce = randomBytes(32).toString("base64url");
    const state = await this.jwtService.signAsync(
      { purpose: "oauth-state", provider, nonce } satisfies OAuthState,
      { secret: this.configService.getOrThrow<string>("auth.accessSecret"), expiresIn: "10m" }
    );
    const authorizationUrl = new URL(this.authorizationEndpoint(provider));
    authorizationUrl.searchParams.set("client_id", clientId);
    authorizationUrl.searchParams.set("redirect_uri", callbackUrl);
    authorizationUrl.searchParams.set("response_type", provider === "apple" ? "code id_token" : "code");
    authorizationUrl.searchParams.set("state", state);

    if (provider === "google") {
      authorizationUrl.searchParams.set("scope", "openid email profile");
      authorizationUrl.searchParams.set("nonce", nonce);
      authorizationUrl.searchParams.set("prompt", "select_account");
    } else if (provider === "apple") {
      authorizationUrl.searchParams.set("scope", "name email");
      authorizationUrl.searchParams.set("nonce", nonce);
      authorizationUrl.searchParams.set("response_mode", "form_post");
    } else {
      authorizationUrl.searchParams.set("scope", "email public_profile");
    }

    return {
      provider,
      state,
      authorizationUrl: authorizationUrl.toString(),
      cookieName: this.oauthStateCookieName(provider),
      cookiePath: this.oauthCallbackPath(provider),
      cookieSameSite: provider === "apple" ? "none" as const : "lax" as const,
      cookieSecure: new URL(this.oauthPublicApiUrl()).protocol === "https:"
    };
  }

  oauthStateCookieName(providerValue: string) {
    return `cf_oauth_state_${this.parseOAuthProvider(providerValue)}`;
  }

  oauthStateCookiePath(providerValue: string) {
    return this.oauthCallbackPath(this.parseOAuthProvider(providerValue));
  }

  oauthCookieSameSite(providerValue: string) {
    return this.parseOAuthProvider(providerValue) === "apple" ? "none" as const : "lax" as const;
  }

  oauthCookieSecure() {
    return new URL(this.oauthPublicApiUrl()).protocol === "https:";
  }

  oauthReturnUrl(values: { code?: string; error?: string }) {
    const returnUrl = new URL("/auth/callback", this.configService.getOrThrow<string>("auth.oauth.frontendUrl"));
    returnUrl.hash = new URLSearchParams(values).toString();
    return returnUrl.toString();
  }

  async completeOAuthCallback(
    providerValue: string,
    code: string,
    state: string,
    stateCookie: string | undefined,
    appleUser?: string
  ) {
    const provider = this.parseOAuthProvider(providerValue);
    if (!code || !state || !stateCookie || !this.constantTimeMatch(state, stateCookie)) {
      throw new UnauthorizedException("OAuth state check failed.");
    }

    let statePayload: OAuthState;
    try {
      statePayload = await this.jwtService.verifyAsync<OAuthState>(state, {
        secret: this.configService.getOrThrow<string>("auth.accessSecret")
      });
    } catch {
      throw new UnauthorizedException("OAuth state expired or invalid.");
    }
    if (statePayload.purpose !== "oauth-state" || statePayload.provider !== provider || !statePayload.nonce) {
      throw new UnauthorizedException("OAuth state did not match the provider.");
    }

    const identity = await this.exchangeProviderCode(provider, code, statePayload.nonce, appleUser);
    const user = await this.findOrCreateOAuthUser(provider, identity);
    const rawCode = randomBytes(32).toString("base64url");
    const handoffSession = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: await bcrypt.hash(rawCode, 8),
        userAgent: `oauth-handoff:${provider}`,
        expiresAt: new Date(Date.now() + 2 * 60 * 1000)
      }
    });

    return `${handoffSession.id}.${rawCode}`;
  }

  async exchangeOAuthCode(code: string) {
    const [sessionId, secret, extra] = code.split(".");
    if (!sessionId || !secret || extra) {
      throw new UnauthorizedException("OAuth sign-in code is invalid or expired.");
    }

    const handoff = await this.prisma.session.findUnique({ where: { id: sessionId } });
    if (
      !handoff ||
      !handoff.userAgent?.startsWith("oauth-handoff:") ||
      handoff.revokedAt ||
      handoff.expiresAt.getTime() <= Date.now() ||
      !(await bcrypt.compare(secret, handoff.refreshTokenHash))
    ) {
      throw new UnauthorizedException("OAuth sign-in code is invalid or expired.");
    }

    const consumed = await this.prisma.session.updateMany({
      where: {
        id: handoff.id,
        userId: handoff.userId,
        userAgent: handoff.userAgent,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        status: SessionStatus.ACTIVE
      },
      data: { revokedAt: new Date(), status: SessionStatus.REVOKED }
    });
    if (consumed.count !== 1) {
      throw new UnauthorizedException("OAuth sign-in code has already been used.");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: handoff.userId },
      include: { role: { include: { permissions: { include: { permission: true } } } } }
    });
    if (!user || user.status === AccountStatus.SUSPENDED || user.status === AccountStatus.REMOVED) {
      throw new UnauthorizedException("This account cannot access Circular Finder right now.");
    }

    const session = await this.createSession(user.id, "oauth-login");
    const permissions = user.role.permissions.map((entry) => entry.permission.key);
    const tokens = await this.signTokens({
      sub: user.id,
      email: user.email,
      role: user.role.key,
      permissions,
      sessionId: session.id
    });
    return {
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role.key },
      ...tokens
    };
  }

  private parseOAuthProvider(value: string): OAuthProvider {
    if (value === "google" || value === "apple" || value === "facebook") return value;
    throw new BadRequestException("OAuth provider is not supported.");
  }

  private oauthSettings() {
    return this.configService.getOrThrow<{
      publicApiUrl: string;
      frontendUrl: string;
      googleClientId: string;
      googleClientSecret: string;
      appleClientId: string;
      appleTeamId: string;
      appleKeyId: string;
      applePrivateKey: string;
      facebookClientId: string;
      facebookClientSecret: string;
      facebookGraphVersion: string;
    }>("auth.oauth");
  }

  private isOAuthConfigured(provider: OAuthProvider) {
    const settings = this.oauthSettings();
    if (provider === "google") return Boolean(settings.googleClientId && settings.googleClientSecret);
    if (provider === "apple") {
      return Boolean(settings.appleClientId && settings.appleTeamId && settings.appleKeyId && settings.applePrivateKey);
    }
    return Boolean(settings.facebookClientId && settings.facebookClientSecret);
  }

  private oauthClientId(provider: OAuthProvider) {
    const settings = this.oauthSettings();
    return provider === "google" ? settings.googleClientId : provider === "apple" ? settings.appleClientId : settings.facebookClientId;
  }

  private oauthPublicApiUrl() {
    return this.oauthSettings().publicApiUrl.replace(/\/$/, "");
  }

  private oauthCallbackPath(provider: OAuthProvider) {
    const apiPrefix = this.configService.get<string>("app.apiPrefix") ?? "api";
    return `/${apiPrefix}/auth/oauth/${provider}/callback`;
  }

  private oauthCallbackUrl(provider: OAuthProvider) {
    const base = this.oauthPublicApiUrl();
    const apiPrefix = this.configService.get<string>("app.apiPrefix") ?? "api";
    const normalizedBase = base.endsWith(`/${apiPrefix}`) ? base : `${base}/${apiPrefix}`;
    return `${normalizedBase}/auth/oauth/${provider}/callback`;
  }

  private authorizationEndpoint(provider: OAuthProvider) {
    if (provider === "google") return "https://accounts.google.com/o/oauth2/v2/auth";
    if (provider === "apple") return "https://appleid.apple.com/auth/authorize";
    const version = this.oauthSettings().facebookGraphVersion;
    const safeVersion = /^v\d+\.\d+$/.test(version) ? version : "v27.0";
    return `https://www.facebook.com/${safeVersion}/dialog/oauth`;
  }

  private constantTimeMatch(left: string, right: string) {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
  }

  private async exchangeProviderCode(provider: OAuthProvider, code: string, nonce: string, appleUser?: string): Promise<OAuthIdentity> {
    const settings = this.oauthSettings();
    const redirectUri = this.oauthCallbackUrl(provider);
    if (provider === "google") {
      const tokens = await this.postToken<ProviderTokenResponse>("https://oauth2.googleapis.com/token", {
        code,
        client_id: settings.googleClientId,
        client_secret: settings.googleClientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code"
      });
      if (!tokens.id_token) throw new UnauthorizedException("Google did not return an identity token.");
      const claims = await this.verifyProviderIdToken("google", tokens.id_token, nonce);
      if (!claims.email || !this.isEmailVerified(claims.email_verified)) {
        throw new UnauthorizedException("Google did not verify an email address for this account.");
      }
      return { subject: claims.sub!, email: claims.email, emailVerified: true, fullName: claims.name };
    }

    if (provider === "apple") {
      const tokens = await this.postToken<ProviderTokenResponse>("https://appleid.apple.com/auth/token", {
        code,
        client_id: settings.appleClientId,
        client_secret: this.createAppleClientSecret(),
        redirect_uri: redirectUri,
        grant_type: "authorization_code"
      });
      if (!tokens.id_token) throw new UnauthorizedException("Apple did not return an identity token.");
      const claims = await this.verifyProviderIdToken("apple", tokens.id_token, nonce);
      if (!claims.email || !this.isEmailVerified(claims.email_verified)) {
        throw new UnauthorizedException("Apple did not verify an email address for this account.");
      }
      return {
        subject: claims.sub!,
        email: claims.email,
        emailVerified: true,
        fullName: this.appleName(appleUser)
      };
    }

    const graphVersion = /^v\d+\.\d+$/.test(settings.facebookGraphVersion) ? settings.facebookGraphVersion : "v27.0";
    const tokenUrl = new URL(`https://graph.facebook.com/${graphVersion}/oauth/access_token`);
    tokenUrl.search = new URLSearchParams({
      client_id: settings.facebookClientId,
      client_secret: settings.facebookClientSecret,
      redirect_uri: redirectUri,
      code
    }).toString();
    const facebookTokens = await this.getJson<ProviderTokenResponse>(tokenUrl.toString());
    if (!facebookTokens.access_token) throw new UnauthorizedException("Facebook did not return an access token.");
    const profileUrl = new URL(`https://graph.facebook.com/${graphVersion}/me`);
    profileUrl.searchParams.set("fields", "id,name,email");
    const profile = await this.getJson<{ id?: string; name?: string; email?: string }>(profileUrl.toString(), {
      headers: { Authorization: `Bearer ${facebookTokens.access_token}` }
    });
    if (!profile.id || !profile.email) {
      throw new UnauthorizedException("Facebook must share an email address to create or find your account.");
    }
    return { subject: profile.id, email: profile.email, emailVerified: true, fullName: profile.name };
  }

  private async postToken<T extends ProviderTokenResponse>(url: string, values: Record<string, string>): Promise<T> {
    return this.getJson<T>(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(values).toString()
    });
  }

  private async getJson<T>(url: string, options?: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetch(url, options);
    } catch {
      throw new UnauthorizedException("The identity provider could not be reached.");
    }
    const payload = await response.json().catch(() => null) as (T & { error?: string; error_description?: string }) | null;
    if (!response.ok || !payload || payload.error) {
      throw new UnauthorizedException("The identity provider rejected the sign-in request.");
    }
    return payload;
  }

  private async verifyProviderIdToken(provider: "google" | "apple", token: string, nonce: string): Promise<OAuthJwtClaims & { sub: string }> {
    const [encodedHeader, encodedPayload, encodedSignature, extra] = token.split(".");
    if (!encodedHeader || !encodedPayload || !encodedSignature || extra) {
      throw new UnauthorizedException("Identity provider returned an invalid identity token.");
    }

    let header: { alg?: string; kid?: string };
    let claims: OAuthJwtClaims;
    try {
      header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8")) as { alg?: string; kid?: string };
      claims = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as OAuthJwtClaims;
    } catch {
      throw new UnauthorizedException("Identity provider returned an invalid identity token.");
    }
    if (header.alg !== "RS256" || !header.kid) throw new UnauthorizedException("Identity token algorithm is not supported.");

    const jwksUrl = provider === "google" ? "https://www.googleapis.com/oauth2/v3/certs" : "https://appleid.apple.com/auth/keys";
    const jwks = await this.getJson<{ keys?: OAuthJwk[] }>(jwksUrl);
    const jwk = jwks.keys?.find((candidate) => candidate.kid === header.kid && candidate.kty === "RSA");
    if (!jwk) throw new UnauthorizedException("Identity provider signing key was not found.");

    let signatureIsValid = false;
    try {
      const publicKey = createPublicKey({ key: jwk as Parameters<typeof createPublicKey>[0] extends { key: infer K } ? K : never, format: "jwk" });
      signatureIsValid = verifyJwtSignature(
        "RSA-SHA256",
        Buffer.from(`${encodedHeader}.${encodedPayload}`),
        publicKey,
        Buffer.from(encodedSignature, "base64url")
      );
    } catch {
      throw new UnauthorizedException("Identity token signature could not be verified.");
    }
    const expectedIssuer = provider === "google" ? ["https://accounts.google.com", "accounts.google.com"] : ["https://appleid.apple.com"];
    const audience = this.oauthClientId(provider);
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (
      !signatureIsValid ||
      !claims.sub ||
      !claims.iss ||
      !expectedIssuer.includes(claims.iss) ||
      !audiences.includes(audience) ||
      typeof claims.exp !== "number" || claims.exp <= Math.floor(Date.now() / 1000) ||
      claims.nonce !== nonce
    ) {
      throw new UnauthorizedException("Identity token validation failed.");
    }
    return claims as OAuthJwtClaims & { sub: string };
  }

  private createAppleClientSecret() {
    const settings = this.oauthSettings();
    const now = Math.floor(Date.now() / 1000);
    const encode = (value: Record<string, string | number>) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const unsigned = `${encode({ alg: "ES256", kid: settings.appleKeyId })}.${encode({ iss: settings.appleTeamId, iat: now, exp: now + 5 * 60, aud: "https://appleid.apple.com", sub: settings.appleClientId })}`;
    const privateKey = settings.applePrivateKey.replace(/\\n/g, "\n");
    const signature = signJwt("sha256", Buffer.from(unsigned), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url");
    return `${unsigned}.${signature}`;
  }

  private appleName(userValue?: string) {
    if (!userValue) return undefined;
    try {
      const parsed = JSON.parse(userValue) as { name?: { firstName?: string; lastName?: string } };
      return [parsed.name?.firstName, parsed.name?.lastName].filter(Boolean).join(" ") || undefined;
    } catch {
      return undefined;
    }
  }

  private isEmailVerified(value: boolean | string | undefined) {
    return value === true || value === "true";
  }

  private async findOrCreateOAuthUser(provider: OAuthProvider, identity: OAuthIdentity) {
    const identityField = provider === "google" ? "googleId" : provider === "apple" ? "appleId" : "facebookId";
    const identityData = provider === "google" ? { googleId: identity.subject } : provider === "apple" ? { appleId: identity.subject } : { facebookId: identity.subject };
    const include = { role: { include: { permissions: { include: { permission: true } } } } } as const;
    const findBySubject = async () => {
      if (provider === "google") return this.prisma.user.findUnique({ where: { googleId: identity.subject }, include });
      if (provider === "apple") return this.prisma.user.findUnique({ where: { appleId: identity.subject }, include });
      return this.prisma.user.findUnique({ where: { facebookId: identity.subject }, include });
    };

    let user = await findBySubject();
    if (!user) {
      const email = identity.email?.trim().toLowerCase();
      if (!email || !identity.emailVerified) {
        throw new UnauthorizedException("This provider did not share a verified email address.");
      }
      user = await this.prisma.user.findUnique({ where: { email }, include });
      if (user && user[identityField] && user[identityField] !== identity.subject) {
        throw new UnauthorizedException("This email is already linked to a different provider account.");
      }

      if (!user) {
        const role = await this.prisma.role.findUnique({ where: { key: RoleKey.STANDARD_USER } });
        if (!role) throw new UnauthorizedException("The standard user role is not available.");
        const name = identity.fullName?.trim() || email.split("@")[0] || "Circular Finder member";
        const handleBase = email.split("@")[0].replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase() || "member";
        user = await this.prisma.user.create({
          data: {
            email,
            fullName: name,
            roleId: role.id,
            emailVerifiedAt: new Date(),
            ...identityData,
            profile: { create: { handle: `${handleBase}-${randomBytes(3).toString("hex")}`, displayName: name, bio: "Circular Finder member", impactPoints: 100 } }
          },
          include
        });
      } else {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { ...identityData, emailVerifiedAt: user.emailVerifiedAt ?? new Date() },
          include
        });
      }
    }

    if (user.status === AccountStatus.SUSPENDED || user.status === AccountStatus.REMOVED) {
      throw new UnauthorizedException("This account cannot access Circular Finder right now.");
    }
    if (!user[identityField]) {
      user = await this.prisma.user.update({ where: { id: user.id }, data: identityData, include });
    }
    return this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() }, include });
  }

  private async createSession(userId: string, context: string) {
    return this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash: await bcrypt.hash(`${context}-${userId}-${Date.now()}`, 8),
        userAgent: `${context}-session`,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
      }
    });
  }

  private async signTokens(payload: { sub: string; email: string; role: RoleKey; permissions: string[]; sessionId: string }) {
    const accessTokenPayload = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      permissions: payload.permissions,
      sessionId: payload.sessionId
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessTokenPayload, {
        secret: this.configService.getOrThrow<string>("auth.accessSecret"),
        expiresIn: this.configService.getOrThrow<string>("auth.accessTtl") as JwtTtl
      }),
      this.jwtService.signAsync(
        {
          sub: payload.sub,
          email: payload.email,
          role: payload.role,
          permissions: payload.permissions,
          sid: payload.sessionId
        },
        {
          secret: this.configService.getOrThrow<string>("auth.refreshSecret"),
          expiresIn: this.configService.getOrThrow<string>("auth.refreshTtl") as JwtTtl
        }
      )
    ]);

    return { accessToken, refreshToken };
  }
}
