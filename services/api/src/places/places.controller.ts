import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { assertRateLimit } from "../common/simple-rate-limit";
import { PopularPlacesQueryDto, SearchPlacesQueryDto } from "./places.dto";
import { PlacesService } from "./places.service";

/**
 * Read-only predefined-location catalogue.
 * Authenticated (global AuthGuard, default deny) like every member API;
 * no mutation endpoints in M3 — the catalogue changes only via the reviewed
 * seed dataset.
 */
@Controller("v1/places")
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  @Get("search")
  search(@CurrentUser() user: AuthUser, @Query() query: SearchPlacesQueryDto) {
    // Autocomplete-friendly budget (~2 req/s sustained) per account.
    const limit = assertRateLimit(`places:${user.accountId}`, 120, 60_000);
    if (!limit.ok) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: `Slow down — try again in ${limit.retryAfterSec}s.`,
      });
    }
    return this.places.search(query);
  }

  @Get("popular")
  popular(@Query() query: PopularPlacesQueryDto) {
    return this.places.popular(query);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.places.getById(id);
  }
}
