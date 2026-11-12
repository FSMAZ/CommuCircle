import { Module } from "@nestjs/common";
import { AdminGuard } from "../admin/admin.guard";
import { BlocksModule } from "../blocks/blocks.module";
import { PricingAdminController } from "./pricing-admin.controller";
import { PricingController } from "./pricing.controller";
import { PricingService } from "./pricing.service";

@Module({
  imports: [BlocksModule],
  controllers: [PricingController, PricingAdminController],
  providers: [PricingService, AdminGuard],
})
export class PricingModule {}
