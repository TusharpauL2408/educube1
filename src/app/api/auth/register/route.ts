import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/server/db";
import User from "@/lib/server/models/User";
import { signToken } from "@/lib/server/auth";
import { apiHandler, HttpErrors } from "@/lib/server/api";
import { RegisterSchema } from "@/lib/server/validators";

export const POST = apiHandler(async (req: NextRequest) => {
  await connectDB();
  const body = await req.json().catch(() => null);
  const data = RegisterSchema.parse(body);

  const existingUser = await User.findOne({
    $or: [{ email: data.email }, { username: data.username }],
  });
  if (existingUser) {
    throw HttpErrors.conflict("User already exists");
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(data.password, salt);

  const user = new User({
    username: data.username,
    email: data.email,
    password: hashedPassword,
    role: data.role || "learner",
  });

  await user.save();

  const token = signToken({ userId: user._id.toString(), role: user.role });

  return NextResponse.json(
    {
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    },
    { status: 201 }
  );
});
