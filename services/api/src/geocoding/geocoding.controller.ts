import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { assertRateLimit } from "../common/simple-rate-limit";
import { ReverseGeocodeQueryDto, SearchGeocodeQueryDto } from "./geocoding.dto";
import { GeocodingService } from "./geocoding.service";

/**
 * Text search and reverse lookup behind the Place catalogue
 * (see Docs/COMMUCIRCLE_MAP_ARCHITECTURE.md §M4). Authenticated (global
 * AuthGuard, default deny) like every member API. No provider base URL or
 * credential ever reaches the response body.
 */
@Controller("v1/geocoding")
export class GeocodingController {
  constructor(private readonly geocoding: GeocodingService) {}

  @Get("search")
  search(@CurrentUser() user: AuthUser, @Query() query: SearchGeocodeQueryDto) {
    // Autocomplete-friendly budget, matches /v1/places/search.
    const limit = assertRateLimit(`geocoding:search:${user.accountId}`, 120, 60_000);
    if (!limit.ok) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: `Slow down — try again in ${limit.retryAfterSec}s.`,
      });
    }
    const hasNear = query.nearLat !== undefined;
    return this.geocoding.search({
      q: query.q,
      city: query.city,
      limit: query.limit,
      near: hasNear
        ? { lat: query.nearLat!, lng: query.nearLng!, radiusM: query.radiusM ?? 5000 }
        : undefined,
    });
  }

  @Get("reverse")
  reverse(@CurrentUser() user: AuthUser, @Query() query: ReverseGeocodeQueryDto) {
    // One manual pin drop at a time; lower budget than search-as-you-type.
    const limit = assertRateLimit(`geocoding:reverse:${user.accountId}`, 30, 60_000);
    if (!limit.ok) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: `Slow down — try again in ${limit.retryAfterSec}s.`,
      });
    }
    return this.geocoding.reverse(query.lat, query.lng, query.city);
  }
}
