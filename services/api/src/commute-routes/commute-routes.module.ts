import { Module } from "@nestjs/common";
import { CommuteRoutesController } from "./commute-routes.controller";
import { CommuteRoutesService } from "./commute-routes.service";

@Module({
  controllers: [CommuteRoutesController],
  providers: [CommuteRoutesService],
  exports: [CommuteRoutesService],
})
export class CommuteRoutesModule {}
