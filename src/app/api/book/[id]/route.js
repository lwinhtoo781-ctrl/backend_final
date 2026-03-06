// Modified: implemented CRUD for Book here, similar to Item.

import { requireAuth, requireRole } from "@/lib/auth";
import { errorResponse, handleOptions, jsonResponse } from "@/lib/cors";
import { Book } from "@/lib/models";
import dbConnect from "@/lib/mongodb";
import mongoose from "mongoose";

export function OPTIONS() {
  return handleOptions();
}

function invalidId(id) {
  return !mongoose.Types.ObjectId.isValid(id);
}

export async function GET(request, context) {
  try {
    const user = await requireAuth(request);
    await dbConnect();

    const id = context.params.id;

    if (invalidId(id)) {
      return jsonResponse({ message: "Invalid book id" }, 400);
    }

    const book = await Book.findById(id);

    if (!book) {
      return jsonResponse({ message: "Book not found" }, 404);
    }

    if (book.status === "DELETED" && user.role !== "ADMIN") {
      return jsonResponse({ message: "Book not found" }, 404);
    }

    return jsonResponse({ book });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request, context) {
  try {
    await requireRole(request, ["ADMIN"]);
    await dbConnect();

    const id = context.params.id;

    if (invalidId(id)) {
      return jsonResponse({ message: "Invalid book id" }, 400);
    }

    const body = await request.json();
    const updates = {};

    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.author !== undefined) updates.author = String(body.author).trim();
    if (body.location !== undefined) updates.location = String(body.location).trim();
    if (body.quantity !== undefined) updates.quantity = Number(body.quantity);
    if (body.status !== undefined) updates.status = body.status;

    const book = await Book.findByIdAndUpdate(id, updates, { new: true });

    if (!book) {
      return jsonResponse({ message: "Book not found" }, 404);
    }

    return jsonResponse({ message: "Book updated", book });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, context) {
  try {
    await requireRole(request, ["ADMIN"]);
    await dbConnect();

    const id = context.params.id;

    if (invalidId(id)) {
      return jsonResponse({ message: "Invalid book id" }, 400);
    }

    const book = await Book.findByIdAndUpdate(
      id,
      { status: "DELETED" },
      { new: true }
    );

    if (!book) {
      return jsonResponse({ message: "Book not found" }, 404);
    }

    return jsonResponse({ message: "Book soft deleted", book });
  } catch (error) {
    return errorResponse(error);
  }
}