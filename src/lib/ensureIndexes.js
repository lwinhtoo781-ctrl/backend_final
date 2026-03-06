import { Book, Borrow, ensureDefaultUsers, User } from "@/lib/models";
import dbConnect from "@/lib/mongodb";

export async function ensureIndexes() {
  await dbConnect();

  await User.syncIndexes();
  await Book.syncIndexes();
  await Borrow.syncIndexes();

  await ensureDefaultUsers();

  return {
    ok: true,
    message: "Indexes synced and default users ensured",
  };
}