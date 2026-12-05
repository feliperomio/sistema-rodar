import { config } from "dotenv";

export function loadAppEnv() {
  const appEnv = process.env.APP_ENV;
  const path = appEnv === "production" ? ".env.production" : appEnv === "development" || appEnv === "test" ? ".env.development" : ".env";
  config({ path });
}
