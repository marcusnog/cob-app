import { IsString, IsOptional, IsObject, IsIn } from "class-validator";

export class CreateWalletDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  aiConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  billingRule?: Record<string, unknown>;
}

export class UpdateWalletDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  aiConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  billingRule?: Record<string, unknown>;

  @IsOptional()
  @IsIn(["ACTIVE", "PAUSED", "CLOSED"])
  status?: string;
}

export class UpdateCompanyDto {
  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}
