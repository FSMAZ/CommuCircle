import type { LatLng } from "../polyline";
import type { RoutingProvider } from "../routing-types";

/** Used when routing is off, misconfigured, or pointed at the public demo. */
export class NullRoutingProvider implements RoutingProvider {
  readonly name = "none";
  readonly available = false;
  readonly dataVersion = null;

  async route(_points: LatLng[], _alternatives: boolean): Promise<never> {
    throw new Error("NullRoutingProvider.route is not called");
  }

  async ping(): Promise<boolean> {
    return false;
  }
}
