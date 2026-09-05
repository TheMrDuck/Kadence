import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import webpush from "web-push";
import { prisma } from "@/lib/prisma";

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(
        "mailto:admin@kadence.app",
        VAPID_PUBLIC_KEY,
        VAPID_PRIVATE_KEY
    );
}

export async function GET() {
    if (!VAPID_PUBLIC_KEY) {
        return NextResponse.json({ error: "Push notifications are not configured" }, { status: 503 });
    }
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