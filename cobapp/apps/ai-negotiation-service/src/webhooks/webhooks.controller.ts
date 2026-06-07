import { Controller, Post } from "@nestjs/common";

@Controller("webhooks")
export class WebhooksController {
  @Post("whatsapp")
  async whatsapp() {
    return { received: true };
  }

  @Post("sms")
  async sms() {
    return { received: true };
  }
}
