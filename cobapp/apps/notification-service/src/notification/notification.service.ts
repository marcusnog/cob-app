import { Injectable } from "@nestjs/common";

@Injectable()
export class NotificationService {
  async send(_payload: {
    debtorId: string;
    channel: string;
    templateId: string;
    variables: Record<string, string>;
  }) {
    // Placeholder: would integrate with SendGrid, Twilio, etc.
    return { status: "queued", message: "Notification queued" };
  }

  async getHistory(_debtorId: string) {
    return { items: [] };
  }
}
