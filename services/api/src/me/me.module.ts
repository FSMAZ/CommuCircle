import { Module } from "@nestjs/common";
import { MeController } from "./me.controller";
import { OnboardingMeController } from "./onboarding.controller";
import { DriverSetupController } from "./driver-setup.controller";
import { RiderSetupController } from "./rider-setup.controller";
import { SuggestedRidesController } from "./suggested-rides.controller";
import { DetailsSetupController } from "./details-setup.controller";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [AuthModule],
  controllers: [
    MeController,
    OnboardingMeController,
    DriverSetupController,
    RiderSetupController,
    SuggestedRidesController,
    DetailsSetupController,
  ],
})
export class MeModule {}
