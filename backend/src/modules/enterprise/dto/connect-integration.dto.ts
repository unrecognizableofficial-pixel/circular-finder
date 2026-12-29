import { IsOptional, IsString, MaxLength } from "class-validator";

export class ConnectIntegrationDto {
  @IsOptional()
  @IsString()
  @MaxLength(512)
  secretKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  publishableKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4096)
  serviceRoleKey?: string;
}
