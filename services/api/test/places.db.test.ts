/**
 * Integration tests for the places catalogue (migration, seed, search, auth).
 *
 * Runs only when TEST_DATABASE_URL points at a database whose name ends in
 * "_test". Each run creates a NEW, uniquely named database next to it
 * (<name>_<run id>), applies all migrations with the non-destructive
 * `prisma migrate deploy`, and drops only that run-created database at the
 * end. No existing database is ever reset or modified. Example:
 *   TEST_DATABASE_URL=postgresql://commucircle:commucircle@localhost:5433/commucircle_m3_test \
 *   JWT_SECRET=test-secret pnpm --filter api test
 */
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { Module, ValidationPipe, type INestApplication } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { NestFactory } from "@nestjs/core";
import { PrismaClient } from "@prisma/client";
import { AuthModule } from "../src/auth/auth.module";
import { HttpExceptionFilter } from "../src/common/http-exception.filter";
import { MailModule } from "../src/mail/mail.module";
import { PlacesModule } from "../src/places/places.module";
import { PrismaModule } from "../src/prisma/prisma.module";
import { loadSeedFile, seedPlaces } from "../prisma/seed-places";

const TEST_URL = process.env.TEST_DATABASE_URL ?? "";
const dbName = TEST_URL ? new URL(TEST_URL).pathname.replace(/^\//, "") : "";
const enabled = Boolean(TEST_URL) && dbName.endsWith("_test");
const API_ROOT = join(__dirname, "..");
const FIXTURE = join(__dirname, "fixtures", "places-fixture.csv");
const KARACHI_CSV = join(API_ROOT, "prisma", "data", "karachi-places.csv");

describe("places catalogue (database)", { skip: !enabled && "set TEST_DATABASE_URL=…_test" }, () => {
  let prisma: PrismaClient;
  let admin: PrismaClient;
  const runDb = `${dbName}_${Date.now().toString(36)}`;
  const runUrl = (() => {
    const u = new URL(TEST_URL);
    u.pathname = `/${runDb}`;
    return u.toString();
  })();

  before(async () => {
    process.env.DATABASE_URL = runUrl;
    process.env.JWT_SECRET ??= "test-secret-m3";
    // Maintenance connection (same server, "postgres" db) to create the run DB.
    const maint = new URL(TEST_URL);
    maint.pathname = "/postgres";
    admin = new PrismaClient({ datasources: { db: { url: maint.toString() } } });
    if (!/^[a-z0-9_]+$/.test(runDb)) throw new Error(`unsafe db name ${runDb}`);
    await admin.$executeRawUnsafe(`CREATE DATABASE "${runDb}"`);
    // Full migration chain, non-destructive (proves the new migration applies
    // cleanly after all existing ones on an empty database).
    execSync("npx prisma migrate deploy", {
      cwd: API_ROOT,
      env: { ...process.env, DATABASE_URL: runUrl },
      stdio: "pipe",
    });
    prisma = new PrismaClient({ datasources: { db: { url: runUrl } } });
  });

  after(async () => {
    await prisma?.$disconnect();
    // Drop only the database this run created a moment ago.
    await admin?.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${runDb}" WITH (FORCE)`);
    await admin?.$disconnect();
  });

  test("migration created table, trigram extension, indexes and CHECKs", async () => {
    const ext = await prisma.$queryRaw<Array<{ extname: string }>>`
      SELECT extname FROM pg_extension WHERE extname = 'pg_trgm'`;
    assert.equal(ext.length, 1);
    const idx = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname FROM pg_indexes WHERE tablename = 'places' ORDER BY indexname`;
    const names = idx.map((i) => i.indexname);
    for (const n of ["places_slug_key", "places_search_text_trgm_idx", "places_wikidata_id_key", "places_osm_id_key"]) {
      assert.ok(names.includes(n), `missing index ${n}`);
    }
    const checks = await prisma.$queryRaw<Array<{ conname: string }>>`
      SELECT conname FROM pg_constraint WHERE conrelid = 'places'::regclass AND contype = 'c'`;
    assert.equal(checks.length, 7);
  });

  test("DB rejects out-of-range coordinates and bad slugs", async () => {
    const base = {
      name: "X", searchText: "| x |", category: "landmark" as const,
      cityId: "karachi", source: "t", sourceLicense: "t",
    };
    await assert.rejects(
      prisma.place.create({ data: { ...base, slug: "khi-bad-lat", lat: 91, lng: 67 } }),
      /places_lat_range_chk/,
    );
    await assert.rejects(
      prisma.place.create({ data: { ...base, slug: "khi-bad-lng", lat: 24, lng: 200 } }),
      /places_lng_range_chk/,
    );
    await assert.rejects(
      prisma.place.create({ data: { ...base, slug: "Bad Slug", lat: 24.9, lng: 67.1 } }),
      /places_slug_format_chk/,
    );
    await assert.rejects(
      prisma.place.create({
        data: { ...base, slug: "khi-half-pickup", lat: 24.9, lng: 67.1, pickupLat: 24.9 },
      }),
      /places_pickup_pair_chk/,
    );
  });

  test("seed is idempotent and never duplicates", async () => {
    const first = await seedPlaces(prisma, FIXTURE);
    assert.equal(first.created, 6);
    const second = await seedPlaces(prisma, FIXTURE);
    assert.deepEqual([second.created, second.updated, second.unchanged], [0, 0, 6]);
    assert.equal(await prisma.place.count({ where: { source: "test-fixture" } }), 6);
  });

  test("seed updates changed rows in place and keeps popularity", async () => {
    await prisma.place.update({ where: { slug: "khi-test-mall-beta" }, data: { popularity: 7, name: "Tampered" } });
    const res = await seedPlaces(prisma, FIXTURE);
    assert.deepEqual([res.created, res.updated], [0, 1]);
    const mall = await prisma.place.findUniqueOrThrow({ where: { slug: "khi-test-mall-beta" } });
    assert.equal(mall.name, "Test Mall Beta");
    assert.equal(mall.popularity, 7); // derived field untouched by seed
  });

  test("seed rejects files with duplicate slugs or invalid rows (no writes)", async () => {
    const { mkdtempSync, writeFileSync, readFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(join(tmpdir(), "places-"));
    const lines = readFileSync(FIXTURE, "utf8").trim().split(/\r?\n/);
    const dup = join(dir, "dup.csv");
    writeFileSync(dup, [...lines, lines[1]].join("\n"));
    assert.throws(() => loadSeedFile(dup), /duplicate slug/);
    const badCoord = join(dir, "bad.csv");
    writeFileSync(badCoord, [lines[0], lines[1]!.replace("24.9300,67.1100", "31.5000,74.3000")].join("\n"));
    assert.throws(() => loadSeedFile(badCoord), /outside karachi bounds/);
  });

  test("real Karachi dataset validates and seeds idempotently", async (t) => {
    const { existsSync } = await import("node:fs");
    if (!existsSync(KARACHI_CSV)) return t.skip("karachi-places.csv not built yet");
    const first = await seedPlaces(prisma, KARACHI_CSV);
    const second = await seedPlaces(prisma, KARACHI_CSV);
    assert.ok(first.created > 0);
    assert.deepEqual([second.created, second.updated], [0, 0]);
    assert.equal(second.unchanged, first.created + first.updated + first.unchanged);
  });

  describe("HTTP API", () => {
    let app: INestApplication;
    let token = "";

    before(async () => {
      // Only the modules under test (app.module also imports unrelated ones).
      @Module({
        imports: [
          ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
          PrismaModule,
          MailModule,
          AuthModule,
          PlacesModule,
        ],
      })
      class PlacesTestModule {}
      // abortOnError:false → bootstrap errors fail the test instead of exiting.
      app = await NestFactory.create(PlacesTestModule, {
        logger: ["error"],
        abortOnError: false,
      });
      // Same pipes/filters as src/main.ts.
      app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
      app.useGlobalFilters(new HttpExceptionFilter());
      await app.init();

      const account = await prisma.account.create({
        data: { email: `places-test-${Date.now()}@example.test` },
      });
      const session = await prisma.session.create({
        data: { accountId: account.id, familyId: account.id },
      });
      token = await new JwtService().signAsync(
        { sub: account.id, sid: session.id },
        { secret: process.env.JWT_SECRET!, expiresIn: 600 },
      );
    });

    after(async () => {
      await app?.close();
    });

    async function get(path: string, auth = true) {
      const server = app.getHttpServer();
      const url = `http://127.0.0.1:${(await listen(server)).port}${path}`;
      const res = await fetch(url, { headers: auth ? { authorization: `Bearer ${token}` } : {} });
      return { status: res.status, body: (await res.json()) as Record<string, unknown> & { items?: Array<Record<string, unknown>> } };
    }

    test("all endpoints require authentication", async () => {
      for (const path of ["/v1/places/search?q=test", "/v1/places/popular", "/v1/places/00000000-0000-0000-0000-000000000000"]) {
        const res = await get(path, false);
        assert.equal(res.status, 401, path);
      }
    });

    test("search by name (fuzzy + typo) and by alias", async () => {
      const byName = await get("/v1/places/search?q=campus%20alpha&city=karachi");
      assert.equal(byName.status, 200);
      assert.equal(byName.body.items![0]!.slug, "khi-test-campus-alpha");
      assert.match(String(byName.body.attribution), /OpenStreetMap/);

      const typo = await get("/v1/places/search?q=campus%20alpah");
      assert.ok(typo.body.items!.some((p) => p.slug === "khi-test-campus-alpha"), "trigram typo match");

      const alias = await get("/v1/places/search?q=alpha%20varsity");
      assert.equal(alias.body.items![0]!.slug, "khi-test-campus-alpha");

      const synonym = await get("/v1/places/search?q=nipa%20chorangi");
      assert.equal(synonym.body.items![0]!.slug, "khi-test-nipa-chowrangi");
    });

    test("category, area and proximity filters", async () => {
      const cat = await get("/v1/places/search?category=hospital&city=karachi");
      assert.ok(cat.body.items!.length >= 1);
      assert.ok(cat.body.items!.every((p) => p.category === "hospital"));

      const area = await get("/v1/places/search?area=clifton");
      assert.ok(area.body.items!.some((p) => p.slug === "khi-test-mall-beta"));
      assert.ok(area.body.items!.every((p) => String(p.area).toLowerCase().includes("clifton")));

      const near = await get("/v1/places/search?nearLat=24.93&nearLng=67.11&radiusM=500");
      assert.ok(near.body.items!.some((p) => p.slug === "khi-test-campus-alpha"));
      assert.ok(near.body.items!.every((p) => Number(p.distanceMeters) <= 500));
    });

    test("hidden places never leak (candidate / inactive)", async () => {
      const res = await get("/v1/places/search?q=test%20hidden");
      assert.ok(!res.body.items!.some((p) => String(p.slug).includes("hidden")));
      const res2 = await get("/v1/places/search?q=test%20inactive%20verified");
      assert.ok(!res2.body.items!.some((p) => String(p.slug).includes("inactive")));
      const hidden = await prisma.place.findUniqueOrThrow({ where: { slug: "khi-test-inactive-verified" } });
      assert.equal((await get(`/v1/places/${hidden.id}`)).status, 404);
    });

    test("get by id, popular, and member-safe fields only", async () => {
      const visible = await prisma.place.findUniqueOrThrow({ where: { slug: "khi-test-hospital-gamma" } });
      const one = await get(`/v1/places/${visible.id}`);
      assert.equal(one.status, 200);
      const place = one.body.place as Record<string, unknown>;
      assert.equal(place.slug, "khi-test-hospital-gamma");
      for (const internal of ["searchText", "search_text", "verificationNote", "source", "isActive"]) {
        assert.equal(internal in place, false, `leaks ${internal}`);
      }
      assert.equal((await get("/v1/places/not-a-uuid")).status, 400);

      const popular = await get("/v1/places/popular?city=karachi&limit=3");
      assert.equal(popular.status, 200);
      assert.ok(popular.body.items!.length <= 3);
    });

    test("pagination, limits and validation", async () => {
      const page1 = await get("/v1/places/search?q=test&limit=2&offset=0");
      const page2 = await get("/v1/places/search?q=test&limit=2&offset=2");
      assert.equal(page1.body.items!.length, 2);
      assert.equal(page1.body.hasMore, true);
      const ids1 = page1.body.items!.map((p) => p.id);
      assert.ok(page2.body.items!.every((p) => !ids1.includes(p.id)), "pages do not overlap");

      for (const bad of [
        "/v1/places/search?limit=0",
        "/v1/places/search?limit=51",
        "/v1/places/search?offset=-1",
        "/v1/places/search?category=casino",
        "/v1/places/search?q=a",
        "/v1/places/search?nearLat=24.9",
        "/v1/places/search?nearLat=95&nearLng=67&radiusM=500",
        "/v1/places/search?unknown=1",
        "/v1/places/popular?limit=21",
      ]) {
        const res = await get(bad);
        assert.equal(res.status, 400, bad);
      }
    });
  });
});

/** Start the Nest HTTP server on an ephemeral port once. */
const listening = new WeakMap<object, Promise<{ port: number }>>();
function listen(server: import("http").Server): Promise<{ port: number }> {
  let p = listening.get(server);
  if (!p) {
    p = new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address() as import("net").AddressInfo;
        resolve({ port: addr.port });
      });
    });
    listening.set(server, p);
  }
  return p;
}

