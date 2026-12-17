import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";
import { cellWithRing, routeCells } from "./route-cells";

/** Routes indexed per batch, and the most batches one sync may run. */
const BATCH = 200;
const MAX_BATCHES_PER_SYNC = 25;
/** A search re-checks for changed routes at most this often. */
const SYNC_EVERY_MS = 3_000;
/** Candidates handed to the scorer; nearest-first by shared cells. */
export const CANDIDATE_LIMIT = 400;

/**
 * Keeps route_cells in step with daily_routes and answers "which routes pass near
 * this rider?" from the index.
 *
 * A route is re-indexed whenever its updated_at moves past cells_indexed_at, so every
 * write path (create, edit, corridor promotion, stop changes) is covered without
 * hooking each one. cells_indexed_at is written with raw SQL so Prisma's @updatedAt
 * doesn't bump updated_at again.
 */
@Injectable()
export class RouteCellIndexService implements OnApplicationBootstrap {
  private readonly log = new Logger(RouteCellIndexService.name);
  private lastSync = 0;
  private running: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    // Backfill existing routes in the background after a deploy.
    void this.syncStale(Number.MAX_SAFE_INTEGER).catch((err: unknown) =>
      this.log.warn(`Route cell backfill failed: ${err instanceof Error ? err.message : String(err)}`),
    );
  }

  /** Index routes created or changed since their last indexing. */
  async syncStale(maxBatches = MAX_BATCHES_PER_SYNC): Promise<void> {
    if (this.running) return this.running;
    this.running = (async () => {
      try {
        const seen = new Set<string>();
        for (let b = 0; b < maxBatches; b += 1) {
          const stale = await this.prisma.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM daily_routes
            WHERE cells_indexed_at IS DISTINCT FROM updated_at
            LIMIT ${BATCH}`;
          const fresh = stale.filter((r) => !seen.has(r.id));
          // Nothing new: the rest changed under us or can't be stamped; next sync retries.
          if (fresh.length === 0) break;
          for (const { id } of fresh) {
            seen.add(id);
            await this.indexRoute(id);
          }
          if (stale.length < BATCH) break;
        }
        this.lastSync = Date.now();
      } finally {
        this.running = null;
      }
    })();
    return this.running;
  }

  async indexRoute(id: string): Promise<void> {
    const route = await this.prisma.dailyRoute.findUnique({
      where: { id },
      select: {
        id: true,
        homeLat: true,
        homeLng: true,
        destLat: true,
        destLng: true,
        encodedPolyline: true,
        updatedAt: true,
        stops: { select: { lat: true, lng: true } },
      },
    });
    if (!route) return;
    const cells = routeCells(route);
    await this.prisma.$transaction([
      this.prisma.routeCell.deleteMany({ where: { dailyRouteId: id } }),
      this.prisma.routeCell.createMany({
        data: cells.map((cell) => ({ dailyRouteId: id, cell })),
        skipDuplicates: true,
      }),
      // Stamp with the exact updated_at we indexed; a later edit makes it stale again.
      this.prisma.$executeRaw`UPDATE daily_routes SET cells_indexed_at = ${route.updatedAt} WHERE id = ${id}::uuid AND updated_at = ${route.updatedAt}`,
    ]);
  }

  /**
   * Active routes passing near the rider's start, ordered so routes that also pass
   * near the destination come first. Null when the index can't answer (then the
   * caller falls back to its old query).
   */
  async candidateRouteIds(
    home: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    excludeAccountId: string,
    opts: { requireSeats?: boolean; nearStartOnly?: boolean } = {},
  ): Promise<string[] | null> {
    const requireSeats = opts.requireSeats ?? true;
    // Ride search: the route must pass near the start. Area peers: start or end.
    const nearStartOnly = opts.nearStartOnly ?? true;
    try {
      if (Date.now() - this.lastSync > SYNC_EVERY_MS) await this.syncStale();
      const homeCells = cellWithRing(home.lat, home.lng);
      const destCells = cellWithRing(destination.lat, destination.lng);
      const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT rc.daily_route_id AS id
        FROM route_cells rc
        JOIN daily_routes dr ON dr.id = rc.daily_route_id
        WHERE rc.cell IN (${Prisma.join([...new Set([...homeCells, ...destCells])])})
          AND dr.status = 'active'
          ${requireSeats ? Prisma.sql`AND dr.seats_available > 0` : Prisma.empty}
          AND dr.account_id <> ${excludeAccountId}::uuid
        GROUP BY rc.daily_route_id
        ${nearStartOnly ? Prisma.sql`HAVING bool_or(rc.cell IN (${Prisma.join(homeCells)}))` : Prisma.empty}
        ORDER BY
          bool_or(rc.cell IN (${Prisma.join(destCells)})) DESC,
          count(*) FILTER (WHERE rc.cell IN (${Prisma.join(homeCells)})) DESC
        LIMIT ${CANDIDATE_LIMIT}`;
      return rows.map((r) => r.id);
    } catch (err) {
      this.log.warn(`Route cell lookup failed: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }
}
