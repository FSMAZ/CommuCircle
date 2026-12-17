import { existsSync, readFileSync } from "fs";
import { isAbsolute, resolve } from "path";
import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

@Injectable()
export class FirebaseAdminService {
  private app: App | null = null;
  private pushApp: App | null = null;

  /** Reads a service-account file; null when the path is unset or unreadable. */
  private static loadAccount(rawPath: string | undefined): ServiceAccount | null {
    const path = rawPath?.trim();
    if (!path) return null;
    const filePath = isAbsolute(path) ? path : resolve(process.cwd(), path);
    if (!existsSync(filePath)) return null;
    try {
      return JSON.parse(readFileSync(filePath, "utf8")) as ServiceAccount;
    } catch {
      return null;
    }
  }

  /** Phone verification (Firebase Auth ID tokens from the website's Firebase project). */
  private getApp(): App {
    if (this.app) {
      return this.app;
    }
    const existing = getApps().find((a) => a.name === "[DEFAULT]");
    if (existing) {
      this.app = existing;
      return existing;
    }
    const serviceAccount = FirebaseAdminService.loadAccount(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    if (!serviceAccount) {
      throw new ServiceUnavailableException({
        code: "FIREBASE_NOT_CONFIGURED",
        message: "Phone verification is not available right now.",
      });
    }
    this.app = initializeApp({ credential: cert(serviceAccount) });
    return this.app;
  }

  /**
   * Push (FCM). Device tokens belong to the Firebase project the mobile app is built
   * with (its google-services.json), which can differ from the website's project.
   * FIREBASE_MESSAGING_SERVICE_ACCOUNT_PATH points at that project's key; without it
   * push uses the phone-verification key.
   */
  private getPushApp(): App {
    if (this.pushApp) {
      return this.pushApp;
    }
    const pushAccount = FirebaseAdminService.loadAccount(process.env.FIREBASE_MESSAGING_SERVICE_ACCOUNT_PATH);
    if (!pushAccount) {
      this.pushApp = this.getApp();
      return this.pushApp;
    }
    this.pushApp = getApps().find((a) => a.name === "push") ?? initializeApp({ credential: cert(pushAccount) }, "push");
    return this.pushApp;
  }

  tryMessaging(): Messaging | null {
    try {
      return getMessaging(this.getPushApp());
    } catch {
      return null;
    }
  }

  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    try {
      return await getAuth(this.getApp()).verifyIdToken(idToken);
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_FIREBASE_TOKEN",
        message: "Phone verification expired. Request a new code.",
      });
    }
  }
}
