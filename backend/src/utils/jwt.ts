import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AuthPayload } from "../types";

export function signToken(payload: AuthPayload) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: "1d" });
}

export function verifyToken(token: string) {
  return jwt.verify(token, env.jwtSecret) as AuthPayload;
}
