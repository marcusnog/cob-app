import * as Joi from "joi";

/** Notification service não usa Prisma — sem DATABASE_URL. */
export const envValidationSchema = Joi.object({
  PORT: Joi.number().default(3004),
  RABBITMQ_URL: Joi.string().optional(),
});
