import { serverDb } from "@/server/db/database";
import { generateToken, verifyPassword } from "@/server/auth/tokens";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return jsonResponse(
        { success: false, error: "Email and password are required" },
        400,
        request
      );
    }

    const user = serverDb.getUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonResponse(
        { success: false, error: "Invalid email or password" },
        401,
        request
      );
    }

    const token = generateToken(user);
    const { passwordHash: _passwordHash, ...safeUser } = user;

    return jsonResponse(
      {
        success: true,
        message: "Authentication successful",
        data: {
          user: safeUser,
          token,
          expiresIn: 86400 * 7,
        },
      },
      200,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Authentication failed", details: String(error) },
      500,
      request
    );
  }
}
