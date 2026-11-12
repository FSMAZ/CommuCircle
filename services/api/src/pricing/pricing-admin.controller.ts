import { Body, Controller, Get, HttpCode, Post, UseGuards } from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { AdminGuard } from "../admin/admin.guard";
import { SetFuelPriceDto, SimulateFareDto } from "./pricing.dto";
import { PricingService } from "./pricing.service";

@Controller("v1/admin/pricing")
@UseGuards(AdminGuard)
export class PricingAdminController {
  constructor(private readonly pricing: PricingService) {}

  @Get("fuel-prices")
  fuel() {
    return this.pricing.listFuelPrices();
  }

  @Get("vehicle-profiles")
  vehicles() {
    return this.pricing.listVehicles();
  }

  @Post("fuel-prices")
  @HttpCode(200)
  setFuel(@CurrentUser() user: AuthUser, @Body() body: SetFuelPriceDto) {
    return this.pricing.setFuelPrice(user.accountId, body);
  }

  @Post("simulate")
  @HttpCode(200)
  simulate(@CurrentUser() user: AuthUser, @Body() body: SimulateFareDto) {
    return this.pricing.simulate(user.accountId, body);
  }

  @Get("metrics")
  metrics() {
    return this.pricing.metrics();
  }
}
