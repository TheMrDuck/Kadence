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

export async function POST(req: NextRequest) {
    try {
        const user = await getUserFromRequest(req);
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { title, body, url, data } = await req.json();

        if (!title || !body) {
            return NextResponse.json({ error: "Title and body required" }, { status: 400 });
        }

        const pushSub = await prisma.pushSubscription.findUnique({
            where: { userId: user.userId },
        });

        if (!pushSub) {
            return NextResponse.json({ error: "No push subscription found" }, { status: 404 });
        }

        const subscription = JSON.parse(pushSub.subscription);

        try {
            await webpush.sendNotification(subscription, JSON.stringify({
                title,
                body,
                url: url || "/",
                data: data || {},
                icon: "/icon-192.png",
                badge: "/icon-192.png",
                vibrate: [100, 50, 100],
                actions: [
                    { action: "open", title: "Open" },
                    { action: "dismiss", title: "Dismiss" },
                ],
            }));

            return NextResponse.json({ success: true });
        } catch (pushError: any) {
            if (pushError.statusCode === 410 || pushError.statusCode === 404) {
                // Subscription expired, delete it
                await prisma.pushSubscription.delete({
                    where: { userId: user.userId },
                });
            }
            throw pushError;
        }
    } catch (error) {
        console.error("Push notification error:", error);
        return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
    }
}