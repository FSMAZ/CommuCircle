import { Module } from "@nestjs/common";
import { AdminGuard } from "../admin/admin.guard";
import { AuthModule } from "../auth/auth.module";
import { MailModule } from "../mail/mail.module";
import { PrismaModule } from "../prisma/prisma.module";
import { CareersAdminController } from "./careers-admin.controller";
import { CareersController } from "./careers.controller";
import { CareersService } from "./careers.service";

@Module({
  imports: [AuthModule, MailModule, PrismaModule],
  controllers: [CareersController, CareersAdminController],
  providers: [CareersService, AdminGuard],
  exports: [CareersService],
})
export class CareersModule {}
