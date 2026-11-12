import { Injectable } from "@nestjs/common";
import { Server } from "socket.io";

export const RealtimeEvents = {
  bookingRequested: "booking.requested",
  bookingAccepted: "booking.accepted",
  bookingDeclined: "booking.declined",
  bookingCancelled: "booking.cancelled",
  tripStarted: "trip.started",
  tripUpdated: "trip.updated",
  tripCompleted: "trip.completed",
  locationUpdated: "location.updated",
  messageCreated: "message.created",
  chatRead: "chat.read",
  fareOffer: "fare.offer",
  notificationCreated: "notification.created",
} as const;

@Injectable()
export class RealtimePublisher {
  private server: Server | null = null;

  attach(server: Server) {
    this.server = server;
  }

  emitToUser(accountId: string, event: string, payload: unknown) {
    this.server?.to(`user:${accountId}`).emit(event, payload);
  }

  emitToUsers(accountIds: string[], event: string, payload: unknown) {
    const unique = [...new Set(accountIds.filter(Boolean))];
    for (const id of unique) {
      this.emitToUser(id, event, payload);
    }
  }

  emitToRoom(room: string, event: string, payload: unknown) {
    this.server?.to(room).emit(event, payload);
  }

  isUserInRoom(accountId: string, room: string): boolean {
    const adapter = this.server?.sockets.adapter;
    if (!adapter) {
      return false;
    }
    const userRoom = adapter.rooms.get(`user:${accountId}`);
    const target = adapter.rooms.get(room);
    if (!userRoom || !target) {
      return false;
    }
    for (const socketId of userRoom) {
      if (target.has(socketId)) {
        return true;
      }
    }
    return false;
  }
}
