import { requireAuth } from "@/lib/auth";
import { errorResponse, handleOptions, jsonResponse } from "@/lib/cors";
import { Book, Borrow } from "@/lib/models";
import dbConnect from "@/lib/mongodb";
import mongoose from "mongoose";

export function OPTIONS() {
  return handleOptions();
}

export async function PATCH(request, context) {
  try {
    const authUser = await requireAuth(request);
    await dbConnect();

    const id = context.params.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse({ message: "Invalid borrow id" }, 400);
    }

    const body = await request.json();
    const newStatus = body?.requestStatus;

    const borrow = await Borrow.findById(id);

    if (!borrow) {
      return jsonResponse({ message: "Borrow request not found" }, 404);
    }

    const isOwner = String(borrow.userId) === authUser.id;
    const isAdmin = authUser.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return jsonResponse({ message: "Forbidden" }, 403);
    }

    const book = await Book.findById(borrow.bookId);

    if (!book) {
      return jsonResponse({ message: "Book not found" }, 404);
    }

    if (isAdmin) {
      if (!["ACCEPTED", "CANCEL-ADMIN"].includes(newStatus)) {
        return jsonResponse(
          { message: "ADMIN can only set ACCEPTED or CANCEL-ADMIN" },
          400
        );
      }

      if (newStatus === "ACCEPTED") {
        if (book.quantity <= 0) {
          borrow.requestStatus = "CLOSE-NO-AVAILABLE-BOOK";
        } else {
          if (borrow.requestStatus !== "ACCEPTED") {
            book.quantity -= 1;
            await book.save();
          }
          borrow.requestStatus = "ACCEPTED";
        }
      }

      if (newStatus === "CANCEL-ADMIN") {
        if (borrow.requestStatus === "ACCEPTED") {
          book.quantity += 1;
          await book.save();
        }
        borrow.requestStatus = "CANCEL-ADMIN";
      }
    } else {
      if (newStatus !== "CANCEL-USER") {
        return jsonResponse(
          { message: "USER can only set CANCEL-USER" },
          400
        );
      }

      if (borrow.requestStatus === "ACCEPTED") {
        book.quantity += 1;
        await book.save();
      }

      borrow.requestStatus = "CANCEL-USER";
    }

    await borrow.save();

    const populated = await Borrow.findById(borrow._id)
      .populate("userId", "email role")
      .populate("bookId", "title author quantity location status");

    return jsonResponse({ message: "Borrow status updated", borrow: populated });
  } catch (error) {
    return errorResponse(error);
  }
}