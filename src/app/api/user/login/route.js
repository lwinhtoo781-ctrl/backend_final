import { signToken } from "@/lib/auth";
import { errorResponse, handleOptions, jsonResponse } from "@/lib/cors";
import { User, ensureDefaultUsers } from "@/lib/models";
import dbConnect from "@/lib/mongodb";

export function OPTIONS() {
  return handleOptions();
}

export async function POST(request) {
  try {
    await dbConnect();
    await ensureDefaultUsers();

    const body = await request.json();
    const email = body?.email?.trim()?.toLowerCase();
    const password = body?.password?.trim();

    if (!email || !password) {
      return jsonResponse({ message: "Email and password are required" }, 400);
    }

    const user = await User.findOne({ email });
    if (!user || user.password !== password) {
      return jsonResponse({ message: "Invalid email or password" }, 401);
    }

    const token = signToken(user);

    return jsonResponse({
      message: "Login successful",
      token,
      user: {
        id: String(user._id),
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}