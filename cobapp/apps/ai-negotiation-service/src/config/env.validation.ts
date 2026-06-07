import * as Joi from "joi";

export const envValidationSchema = Joi.object({
  DATABASE_URL: Joi.string().required(),
  JWT_SECRET: Joi.string().min(32).required(),
  GROQ_API_KEY: Joi.string().allow("").optional(),
  PORT: Joi.number().default(3006),
});
