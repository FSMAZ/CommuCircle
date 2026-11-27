import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import { ApplicationStatus } from "@prisma/client";
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { AdminGuard } from "../admin/admin.guard";
import { CareersService } from "./careers.service";

class ListApplicationsQueryDto {
  @IsOptional()
  @IsIn([
    "submitted",
    "under_review",
    "shortlisted",
    "interview",
    "rejected",
    "hired",
  ])
  status?: ApplicationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  pageSize?: string;
}

class PatchApplicationStatusDto {
  @IsIn([
    "submitted",
    "under_review",
    "shortlisted",
    "interview",
    "rejected",
    "hired",
  ])
  status!: ApplicationStatus;
}

@Controller("v1/admin/careers")
@UseGuards(AdminGuard)
export class CareersAdminController {
  constructor(private readonly careers: CareersService) {}

  @Get("applications")
  list(@Query() query: ListApplicationsQueryDto) {
    return this.careers.adminListApplications({
      status: query.status,
      search: query.search,
      page: query.page ? Number(query.page) : 1,
      pageSize: query.pageSize ? Number(query.pageSize) : 25,
    });
  }

  @Get("applications/:id")
  one(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.careers.adminGetApplication(id);
  }

  @Patch("applications/:id/status")
  patchStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: PatchApplicationStatusDto,
  ) {
    return this.careers.adminUpdateApplicationStatus(id, body.status);
  }

  @Post("applications/:id/retry-email")
  retryEmail(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.careers.adminRetryHrEmail(id);
  }

  @Get("applications/:id/cv")
  @Header("Cache-Control", "private, no-store")
  async downloadCv(
    @CurrentUser() user: AuthUser,
    @Param("id", new ParseUUIDPipe()) id: string,
  ): Promise<StreamableFile> {
    const cv = await this.careers.getCvForOwnerOrAdmin(
      user.accountId,
      id,
      true,
    );
    return new StreamableFile(cv.stream, {
      disposition: `attachment; filename="${cv.filename.replace(/"/g, "")}"`,
      type: "application/octet-stream",
    });
  }
}
