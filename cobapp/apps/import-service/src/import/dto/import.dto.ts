import { IsOptional, IsObject } from "class-validator";

export class MappingDto {
  @IsOptional()
  @IsObject()
  columnMapping?: Record<string, string | null>;
}

export class ConfirmDto {
  // Reserved for future options (e.g. deduplication strategy)
}
