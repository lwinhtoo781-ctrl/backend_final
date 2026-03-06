import { handleOptions, jsonResponse } from "@/lib/cors";

export function OPTIONS() {
  return handleOptions();
}

export async function POST() {
  return jsonResponse({ message: "Logout successful" });
}