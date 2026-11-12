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

  private getApp(): App {
    if (this.app) {
      return this.app;
    }

    const existing = getApps()[0];
    if (existing) {
      this.app = existing;
      return existing;
    }

    const rawPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
    if (!rawPath) {
      throw new ServiceUnavailableException({
        code: "FIREBASE_NOT_CONFIGURED",
        message: "Phone verification is not available right now.",
      });
    }

    const filePath = isAbsolute(rawPath)
      ? rawPath
      : resolve(process.cwd(), rawPath);
    if (!existsSync(filePath)) {
      throw new ServiceUnavailableException({
        code: "FIREBASE_NOT_CONFIGURED",
        message: "Phone verification is not available right now.",
      });
    }

    let serviceAccount: ServiceAccount;
    try {
      serviceAccount = JSON.parse(
        readFileSync(filePath, "utf8"),
      ) as ServiceAccount;
    } catch {
      throw new ServiceUnavailableException({
        code: "FIREBASE_NOT_CONFIGURED",
        message: "Phone verification is not available right now.",
      });
    }

    this.app = initializeApp({
      credential: cert(serviceAccount),
    });
    return this.app;
  }

  tryMessaging(): Messaging | null {
    try {
      return getMessaging(this.getApp());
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
