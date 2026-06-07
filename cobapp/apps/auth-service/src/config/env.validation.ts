import * as Joi from "joi";

export const envValidationSchema = Joi.object({
  DATABASE_URL: Joi.string().required(),
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  REDIS_URL: Joi.string().required(),
  REFRESH_TOKEN_TTL_SECONDS: Joi.number().optional(),
  PORT: Joi.number().default(3001),
  BCRYPT_ROUNDS: Joi.number().optional(),
});
