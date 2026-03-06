// Modified: implemented CRUD for Book here, similar to Item.

import { requireAuth, requireRole } from "@/lib/auth";
import { errorResponse, handleOptions, jsonResponse } from "@/lib/cors";
import { Book } from "@/lib/models";
import dbConnect from "@/lib/mongodb";

export function OPTIONS() {
  return handleOptions();
}

export async function GET(request) {
  try {
    const user = await requireAuth(request);
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const title = searchParams.get("title") || "";
    const author = searchParams.get("author") || "";
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    const filter = {};

    if (title) {
      filter.title = { $regex: title, $options: "i" };
    }

    if (author) {
      filter.author = { $regex: author, $options: "i" };
    }

    if (!(user.role === "ADMIN" && includeDeleted)) {
      filter.status = "ACTIVE";
    }

    const books = await Book.find(filter).sort({ createdAt: -1 });

    return jsonResponse({ books });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    await requireRole(request, ["ADMIN"]);
    await dbConnect();

    const body = await request.json();
    const title = body?.title?.trim();
    const author = body?.author?.trim();
    const quantity = Number(body?.quantity);
    const location = body?.location?.trim();

    if (!title || !author || Number.isNaN(quantity) || !location) {
      return jsonResponse(
        { message: "title, author, quantity, location are required" },
        400
      );
    }

    const book = await Book.create({
      title,
      author,
      quantity,
      location,
      status: "ACTIVE",
    });

    return jsonResponse({ message: "Book created", book }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}