import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/lib/mongo";
import { OrganizationalKnowledge } from "@/models/OrganizationalKnowledge";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    console.log(userId)
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    // Check if organizational knowledge exists for this user
    const knowledge = await OrganizationalKnowledge.findOne({ userId });

    const isOnboarded = !!knowledge;

    return NextResponse.json(
      {
        isOnboarded,
        message: isOnboarded
          ? "User has completed onboarding"
          : "User has not completed onboarding",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error checking onboarding status:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
