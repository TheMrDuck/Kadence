import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import webpush from "web-push";
import { prisma } from "@/lib/prisma";

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || "BEl62iUYgUivxIkv69yViEuiBIa40HI1mZL4W3PStL4xL6S4J7T3J6K5T2Q8V1X9Z8Y7W6V5U4T3S2R1Q0P9O8N7M6L5K4J3H2G1F0E9D8C7B6A5Z4Y3X2W1V";
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "YOUR_PRIVATE_KEY_HERE";

webpush.setVapidDetails(
    "mailto:admin@kadence.app",
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
);

export async function GET() {
    return NextResponse.json({ publicKey: VAPID_PUBLIC_KEY });
}

export async function POST(req: NextRequest) {
    try {
        const user = await getUserFromRequest(req);
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { subscription, action } = await req.json();

        if (action === "subscribe") {
            if (!subscription) {
                return NextResponse.json({ error: "Subscription required" }, { status: 400 });
            }

            await prisma.pushSubscription.upsert({
                where: { userId: user.userId },
                update: { subscription: JSON.stringify(subscription) },
                create: { userId: user.userId, subscription: JSON.stringify(subscription) },
            });

            return NextResponse.json({ success: true });
        }

        if (action === "unsubscribe") {
            await prisma.pushSubscription.delete({
                where: { userId: user.userId },
            }).catch(() => {});

            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    } catch (error) {
        console.error("Push subscription error:", error);
        return NextResponse.json({ error: "Failed to manage subscription" }, { status: 500 });
    }
}