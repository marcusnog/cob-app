import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ImportService } from "./import.service";
import { importUploadOptions } from "./multer.config";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { TokenPayload } from "@debtflow/shared-types";
import { MappingDto } from "./dto/import.dto";

@Controller("imports")
@UseGuards(JwtAuthGuard)
export class ImportController {
  constructor(private readonly importService: ImportService) {}

  @Post("upload")
  @UseInterceptors(FileInterceptor("file", importUploadOptions))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body("walletId") walletId: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.importService.upload(file, walletId, user);
  }

  @Get(":id/preview")
  async preview(@Param("id") id: string, @CurrentUser() user: TokenPayload) {
    return this.importService.getPreview(id, user);
  }

  @Post(":id/mapping")
  async mapping(
    @Param("id") id: string,
    @Body() dto: MappingDto,
    @CurrentUser() user: TokenPayload
  ) {
    return this.importService.applyMapping(id, dto, user);
  }

  @Post(":id/confirm")
  async confirm(
    @Param("id") id: string,
    @CurrentUser() user: TokenPayload
  ) {
    return this.importService.confirmImport(id, user);
  }

  @Get(":id/status")
  async status(@Param("id") id: string, @CurrentUser() user: TokenPayload) {
    return this.importService.getStatus(id, user);
  }

  @Get(":id/errors")
  async errors(@Param("id") id: string, @CurrentUser() user: TokenPayload) {
    return this.importService.getErrors(id, user);
  }
}
