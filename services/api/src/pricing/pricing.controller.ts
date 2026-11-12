import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PreLaunchGuard } from "../common/pre-launch.guard";
import {
  CustomPreviewDto,
  EstimateFareDto,
  SubmitOfferDto,
} from "./pricing.dto";
import { PricingService } from "./pricing.service";

@Controller("v1/me/pricing")
@UseGuards(PreLaunchGuard)
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Get("fuel-prices")
  fuel() {
    return this.pricing.listFuelPrices();
  }

  @Get("vehicle-profiles")
  vehicles() {
    return this.pricing.listVehicles();
  }

  @Post("estimate")
  @HttpCode(200)
  estimate(@CurrentUser() user: AuthUser, @Body() body: EstimateFareDto) {
    return this.pricing.estimate(user.accountId, body);
  }

  @Post("custom-offer")
  @HttpCode(200)
  custom(@CurrentUser() user: AuthUser, @Body() body: CustomPreviewDto) {
    return this.pricing.previewCustom(
      user.accountId,
      body.calculationId,
      body.amountPkr,
      Boolean(body.acknowledged),
    );
  }

  @Post("offers")
  @HttpCode(200)
  offer(@CurrentUser() user: AuthUser, @Body() body: SubmitOfferDto) {
    return this.pricing.submitOffer(user.accountId, body);
  }

  @Get("offers")
  offers(@CurrentUser() user: AuthUser) {
    return this.pricing.listOffers(user.accountId);
  }

  @Get("offers/:id")
  one(@CurrentUser() user: AuthUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.pricing.getOffer(user.accountId, id);
  }

  @Post("offers/:id/accept")
  @HttpCode(200)
  accept(@CurrentUser() user: AuthUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.pricing.accept(user.accountId, id);
  }

  @Post("offers/:id/reject")
  @HttpCode(200)
  reject(@CurrentUser() user: AuthUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.pricing.reject(user.accountId, id);
  }
}
