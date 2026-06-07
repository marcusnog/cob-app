import { Controller, Post, Get, Body, Param } from "@nestjs/common";
import { NotificationService } from "./notification.service";

@Controller("notifications")
export class NotificationController {
  constructor(private readonly notification: NotificationService) {}

  @Post("send")
  async send(@Body() body: { debtorId: string; channel: string; templateId: string; variables: Record<string, string> }) {
    return this.notification.send(body);
  }

  @Get("history/:debtorId")
  async history(@Param("debtorId") debtorId: string) {
    return this.notification.getHistory(debtorId);
  }
}
