import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/server/db";
import User from "@/lib/server/models/User";
import { signToken } from "@/lib/server/auth";
import { apiHandler, HttpErrors } from "@/lib/server/api";
import { LoginSchema } from "@/lib/server/validators";

export const POST = apiHandler(async (req: NextRequest) => {
  await connectDB();
  const body = await req.json().catch(() => null);
  const data = LoginSchema.parse(body);

  const user = await User.findOne({ email: data.email }).select("+password");
  if (!user) {
    throw HttpErrors.unauthorized("Invalid credentials");
  }

  const isMatch = await bcrypt.compare(data.password, user.password);
  if (!isMatch) {
    throw HttpErrors.unauthorized("Invalid credentials");
  }

  const token = signToken({ userId: user._id.toString(), role: user.role });

  return NextResponse.json({
    token,
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  });
});
