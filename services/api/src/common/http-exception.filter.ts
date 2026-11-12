import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Request, Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();
    const requestId = request.requestId ?? "unknown";

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_ERROR";
    let message = "Something went wrong on our side.";
    let details: Record<string, unknown> | undefined;

    if (!(exception instanceof HttpException) || exception.getStatus() >= 500) {
      console.error(
        `[${requestId}]`,
        exception instanceof Error ? exception.stack : exception,
      );
    }

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "string") {
        message = body;
        code = HttpStatus[status] ?? "HTTP_ERROR";
      } else if (body && typeof body === "object") {
        const obj = body as Record<string, unknown>;
        message = String(obj.message ?? message);
        if (Array.isArray(obj.message)) {
          message = obj.message.join(", ");
          details = { validation: obj.message };
        }
        code = String(obj.code ?? codeFromStatus(status));
        if (obj.details && typeof obj.details === "object") {
          details = obj.details as Record<string, unknown>;
        }
      }
    }

    response.status(status).json({
      error: {
        code,
        message,
        details,
        request_id: requestId,
      },
    });
  }
}

function codeFromStatus(status: number): string {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "RATE_LIMITED";
    default:
      return "HTTP_ERROR";
  }
}
