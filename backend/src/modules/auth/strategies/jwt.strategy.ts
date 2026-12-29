import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AccountStatus, SessionStatus } from "@prisma/client";
import { PrismaService } from "@/prisma/prisma.service";
import type { RequestUser } from "@/common/interfaces/request-user.interface";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService, private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>("auth.accessSecret")
    });
  }

  async validate(payload: RequestUser) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } }
        }
      }
    });

    if (!user || user.status === AccountStatus.SUSPENDED || user.status === AccountStatus.REMOVED) {
      throw new UnauthorizedException("This account cannot access Circular Finder right now.");
    }

    if (payload.sessionId) {
      const session = await this.prisma.session.findFirst({
        where: {
          id: payload.sessionId,
          userId: user.id,
          revokedAt: null,
          status: SessionStatus.ACTIVE,
          expiresAt: { gt: new Date() }
        },
        select: { id: true }
      });
      if (!session) throw new UnauthorizedException("Session revoked or expired.");
    }

    return {
      sub: user.id,
      email: user.email,
      role: user.role.key,
      permissions: user.role.permissions.map((entry) => entry.permission.key),
      sessionId: payload.sessionId
    } satisfies RequestUser;
  }
}
