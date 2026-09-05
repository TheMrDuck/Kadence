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

export async function POST(req: NextRequest) {
    try {
        const user = await getUserFromRequest(req);
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
            return NextResponse.json({ error: "Push notifications are not configured" }, { status: 503 });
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