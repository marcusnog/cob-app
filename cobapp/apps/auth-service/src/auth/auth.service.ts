import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import { PrismaService } from "@debtflow/database";
import type { Role, TokenPayload } from "@debtflow/shared-types";
import { RedisService } from "../redis/redis.service";
import { RegisterDto, LoginDto } from "./dto/auth.dto";

interface RefreshJwtPayload {
  sub: string;
  tenantId: string;
  role: string;
  type?: string;
  jti?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly prisma: PrismaService
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existingUser) {
      throw new ConflictException("Email already registered");
    }

    const existingCompany = await this.prisma.company.findUnique({
      where: { cnpj: dto.companyCnpj.replace(/\D/g, "") },
    });
    if (existingCompany) {
      throw new ConflictException("CNPJ already registered");
    }

    const schemaName = `tenant_${crypto.randomUUID().replace(/-/g, "_")}`;
    const company = await this.prisma.company.create({
      data: {
        name: dto.companyName,
        cnpj: dto.companyCnpj.replace(/\D/g, ""),
        schemaName,
      },
    });

    const bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS ?? "8", 10) || 8;
    const hashedPassword = await bcrypt.hash(dto.password, bcryptRounds);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        password: hashedPassword,
        name: dto.name,
        role: dto.role ?? "COMPANY_ADMIN",
      },
    });

    await this.prisma.tenantUser.create({
      data: {
        userId: user.id,
        companyId: company.id,
        role: "COMPANY_ADMIN",
      },
    });

    return this.generateTokens(user.id, company.id, "COMPANY_ADMIN");
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { tenants: { include: { company: true } } },
    });

    if (!user || !user.tenants.length) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const tenant = dto.companyId
      ? user.tenants.find((t) => t.companyId === dto.companyId)
      : user.tenants[0];

    if (!tenant) {
      throw new UnauthorizedException("Access denied to this company");
    }

    return this.generateTokens(user.id, tenant.companyId, tenant.role as Role);
  }

  async refresh(refreshToken: string) {
    const refreshSecret =
      this.config.get<string>("JWT_REFRESH_SECRET") ?? "dev-refresh";
    let decoded: RefreshJwtPayload;
    try {
      decoded = this.jwtService.verify(refreshToken, {
        secret: refreshSecret,
      }) as RefreshJwtPayload;
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    if (decoded.type !== "refresh" || !decoded.jti) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const redisKey = `refresh:${decoded.sub}:${decoded.jti}`;
    const stored = await this.redis.get(redisKey);
    if (!stored) {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    await this.redis.del(redisKey);
    await this.redis.srem(`user_tokens:${decoded.sub}`, decoded.jti);

    return this.generateTokens(
      decoded.sub,
      decoded.tenantId,
      decoded.role as Role
    );
  }

  async logout(userId: string) {
    const setKey = `user_tokens:${userId}`;
    const jtis = await this.redis.smembers(setKey);
    for (const jti of jtis) {
      await this.redis.del(`refresh:${userId}:${jti}`);
    }
    await this.redis.del(setKey);
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!user) {
      return { message: "If email exists, reset link will be sent" };
    }
    // TODO: Send email with reset token
    return { message: "If email exists, reset link will be sent" };
  }

  async getProfile(user: TokenPayload) {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tenants: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
                cnpj: true,
                plan: true,
              },
            },
          },
        },
      },
    });

    if (!dbUser) {
      throw new NotFoundException("User not found");
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: user.role,
      tenantId: user.tenantId,
      permissions: this.getPermissions(user.role as Role),
      companies: dbUser.tenants.map((t) => ({
        id: t.company.id,
        name: t.company.name,
        role: t.role,
      })),
    };
  }

  private async generateTokens(
    userId: string,
    tenantId: string,
    role: Role
  ) {
    const payload: TokenPayload = {
      sub: userId,
      tenantId,
      role,
      permissions: this.getPermissions(role),
      iat: Math.floor(Date.now() / 1000),
      exp: 0,
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: "15m" });

    const ttl = this.getRefreshTtlSeconds();
    const jti = randomUUID();
    const refreshSecret =
      this.config.get<string>("JWT_REFRESH_SECRET") ?? "dev-refresh";
    const refreshToken = this.jwtService.sign(
      {
        sub: userId,
        tenantId,
        role,
        type: "refresh",
        jti,
      },
      { secret: refreshSecret, expiresIn: ttl }
    );

    await this.redis.set(
      `refresh:${userId}:${jti}`,
      JSON.stringify({ tenantId, role }),
      "EX",
      ttl
    );
    await this.redis.sadd(`user_tokens:${userId}`, jti);
    await this.redis.expire(`user_tokens:${userId}`, ttl);

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
    };
  }

  private getRefreshTtlSeconds(): number {
    const raw = this.config.get<string>("REFRESH_TOKEN_TTL_SECONDS");
    const n = parseInt(raw ?? "604800", 10);
    return Number.isFinite(n) && n > 0 ? n : 604800;
  }

  private getPermissions(role: Role): string[] {
    const permissions: Record<Role, string[]> = {
      SUPER_ADMIN: ["*"],
      COMPANY_ADMIN: [
        "companies:read",
        "companies:write",
        "wallets:*",
        "debtors:*",
        "imports:*",
        "reports:*",
        "settings:*",
      ],
      COMPANY_USER: [
        "companies:read",
        "wallets:read",
        "debtors:*",
        "imports:read",
        "reports:read",
      ],
      AGENT: ["debtors:read", "sessions:*", "proposals:*"],
      READONLY: ["*:read"],
    };
    return permissions[role] ?? [];
  }
}
