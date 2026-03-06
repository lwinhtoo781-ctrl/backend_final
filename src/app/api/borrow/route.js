// Modified: Implement list existing request
// Modified: Implement create a new request

import { requireAuth, requireRole } from "@/lib/auth";
import { errorResponse, handleOptions, jsonResponse } from "@/lib/cors";
import { Book, Borrow } from "@/lib/models";
import dbConnect from "@/lib/mongodb";
import mongoose from "mongoose";

export function OPTIONS() {
  return handleOptions();
}

export async function GET(request) {
  try {
    const user = await requireAuth(request);
    await dbConnect();

    let borrows;

    if (user.role === "ADMIN") {
      borrows = await Borrow.find({})
        .populate("userId", "email role")
        .populate("bookId", "title author quantity location status")
        .sort({ createdAt: -1 });
    } else {
      borrows = await Borrow.find({ userId: user.id })
        .populate("userId", "email role")
        .populate("bookId", "title author quantity location status")
        .sort({ createdAt: -1 });
    }

    return jsonResponse({ borrows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const user = await requireRole(request, ["USER"]);
    await dbConnect();

    const body = await request.json();
    const bookId = body?.bookId;
    const targetDate = body?.targetDate;

    if (!bookId || !targetDate) {
      return jsonResponse({ message: "bookId and targetDate are required" }, 400);
    }

    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      return jsonResponse({ message: "Invalid book id" }, 400);
    }

    const book = await Book.findById(bookId);

    if (!book || book.status === "DELETED") {
      return jsonResponse({ message: "Book not found" }, 404);
    }

    const requestStatus =
      book.quantity > 0 ? "INIT" : "CLOSE-NO-AVAILABLE-BOOK";

    const borrow = await Borrow.create({
      userId: user.id,
      bookId,
      targetDate,
      requestStatus,
      createdAtRequest: new Date(),
    });

    const populated = await Borrow.findById(borrow._id)
      .populate("userId", "email role")
      .populate("bookId", "title author quantity location status");

    return jsonResponse(
      { message: "Borrow request created", borrow: populated },
      201
    );
  } catch (error) {
    return errorResponse(error);
  }
}