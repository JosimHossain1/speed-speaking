import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  ver: number;
}

export function signToken(payload: JwtPayload): string {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ["HS256"],
  }) as JwtPayload;

  if (
    !decoded ||
    typeof decoded.sub !== "string" ||
    typeof decoded.ver !== "number"
  ) {
    throw new Error("Invalid token payload");
  }
  return decoded;
}
