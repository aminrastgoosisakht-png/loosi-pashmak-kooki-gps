import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "denasil_session";

function secretKey() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET باید حداقل ۳۲ نویسه باشد.");
  return new TextEncoder().encode(value);
}

export async function createSession(user: { id: string; email: string; platformRole: string }) {
  return new SignJWT({ email: user.email, role: user.platformRole })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey());
}

export async function verifySession(token: string) {
  const { payload } = await jwtVerify(token, secretKey());
  return payload;
}
