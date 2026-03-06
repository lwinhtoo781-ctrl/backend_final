// Modified: implemented authentication and role-based access control here.

import { User } from "@/lib/models";
import dbConnect from "@/lib/mongodb";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function getTokenFromRequest(request) {
  const authHeader = request.headers.get("authorization") || "";

  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

export async function getAuthUser(request) {
  const token = getTokenFromRequest(request);
  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    await dbConnect();

    const user = await User.findById(payload.id).lean();
    if (!user) return null;

    return {
      id: String(user._id),
      email: user.email,
      role: user.role,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(request) {
  const user = await getAuthUser(request);

  if (!user) {
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }

  return user;
}

export async function requireRole(request, roles = ["ADMIN"]) {
  const user = await requireAuth(request);

  if (!roles.includes(user.role)) {
    const err = new Error("Forbidden");
    err.status = 403;
    throw err;
  }

  return user;
}