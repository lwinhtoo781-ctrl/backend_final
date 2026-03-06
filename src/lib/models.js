import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["ADMIN", "USER"],
      required: true,
    },
  },
  { timestamps: true }
);

const BookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["ACTIVE", "DELETED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true }
);

const BorrowSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
    createdAtRequest: {
      type: Date,
      default: Date.now,
    },
    targetDate: {
      type: Date,
      required: true,
    },
    requestStatus: {
      type: String,
      enum: [
        "INIT",
        "CLOSE-NO-AVAILABLE-BOOK",
        "ACCEPTED",
        "CANCEL-ADMIN",
        "CANCEL-USER",
      ],
      default: "INIT",
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", UserSchema);
export const Book = mongoose.models.Book || mongoose.model("Book", BookSchema);
export const Borrow = mongoose.models.Borrow || mongoose.model("Borrow", BorrowSchema);

export async function ensureDefaultUsers() {
  const adminEmail = "admin@test.com";
  const userEmail = "user@test.com";

  const admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    await User.create({
      email: adminEmail,
      password: "admin123",
      role: "ADMIN",
    });
  }

  const user = await User.findOne({ email: userEmail });
  if (!user) {
    await User.create({
      email: userEmail,
      password: "user123",
      role: "USER",
    });
  }
}