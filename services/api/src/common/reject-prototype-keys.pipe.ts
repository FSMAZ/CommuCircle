import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from "@nestjs/common";

const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function hasForbiddenKey(value: unknown, depth = 0): boolean {
  if (depth > 32 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value))
    return value.some((v) => hasForbiddenKey(v, depth + 1));
  for (const key of Object.keys(value)) {
    if (FORBIDDEN.has(key)) return true;
    if (hasForbiddenKey((value as Record<string, unknown>)[key], depth + 1))
      return true;
  }
  return false;
}

/** Blocks prototype-pollution payloads (`__proto__`, `constructor`, `prototype`) anywhere in input. */
@Injectable()
export class RejectPrototypeKeysPipe implements PipeTransform {
  transform(value: unknown) {
    if (hasForbiddenKey(value)) {
      throw new BadRequestException({
        code: "BAD_REQUEST",
        message: "Request contains a forbidden field name.",
      });
    }
    return value;
  }
}
