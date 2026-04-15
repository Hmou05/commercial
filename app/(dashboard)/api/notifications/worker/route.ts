import { NextResponse } from "next/server"
import { processScheduledNotifications } from "@/lib/notification-scheduler"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    // Recommendation: Secure this endpoint with an API key/secret in production
    // const authHeader = request.headers.get("authorization");
    // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    //   return new NextResponse("Unauthorized", { status: 401 });
    // }
    
    const result = await processScheduledNotifications()
    
    return NextResponse.json(result)
  } catch (error) {
    console.error("Error in notification worker API:", error)
    return NextResponse.json(
      { success: false, error: "Failed to process notifications" },
      { status: 500 }
    )
  }
}
