import Link from "next/link";
import { Clock, CircleCheck, Unlink, X, Ban } from "lucide-react";

type Reason = "expired" | "used" | "rejected" | "canceled" | "not-found" | "missing";

const CONFIG: Record<Reason, {
    eyebrow: string;
    title: string;
    body: string;
    icon: typeof Clock;
    iconWrap: string;
    iconColor: string;
}> = {
    expired: {
        eyebrow: "Invitation expired",
        title: "This invitation has expired",
        body: "Invitations are valid for 7 days. Ask whoever invited you to send a new one.",
        icon: Clock,
        iconWrap: "bg-amber-500/15",
        iconColor: "text-amber-600",
    },
    used: {
        eyebrow: "Already accepted",
        title: "This invitation was already used",
        body: "Looks like this invite has already been accepted. Try signing in to your account.",
        icon: CircleCheck,
        iconWrap: "bg-emerald-500/15",
        iconColor: "text-emerald-600",
    },
    rejected: {
        eyebrow: "Rejected",
        title: "This invitation was rejected",
        body: "Looks like this invite was rejected by the user.",
        icon: X,
        iconWrap: "bg-red-500/15",
        iconColor: "text-red-600",
    },
    canceled: {
        eyebrow: "Invitation cancelled",
        title: "This invitation was cancelled",
        body: "The organization cancelled this invitation. Reach out to them if you think this was a mistake.",
        icon: Ban,
        iconWrap: "bg-red-500/15",
        iconColor: "text-red-600",
    },
    "not-found": {
        eyebrow: "Invalid link",
        title: "We couldn't find this invitation",
        body: "This link may be broken or incomplete. Double-check it, or ask for a new invitation.",
        icon: Unlink,
        iconWrap: "bg-red-500/15",
        iconColor: "text-red-600",
    },
    missing: {
        eyebrow: "Invalid link",
        title: "We couldn't find this invitation",
        body: "This link may be broken or incomplete. Double-check it, or ask for a new invitation.",
        icon: Unlink,
        iconWrap: "bg-red-500/15",
        iconColor: "text-red-600",
    },
};

const InvitationInvalid = ({ reason }: { reason: Reason }) => {
    const { eyebrow, title, body, icon: Icon, iconWrap, iconColor } = CONFIG[reason];

    return (
        <main className="min-h-screen flex items-center justify-center bg-background px-8 py-12">
            <div className="w-full max-w-md">
                <div className="bg-card shadow-md styled-shape rounded-lg border border-border p-10 text-center">
                    <div className={`w-13 h-13 mx-auto mb-5 styled-shape rounded-lg flex items-center justify-center ${iconWrap}`}>
                        <Icon className={`h-6 w-6 ${iconColor}`} />
                    </div>
                    <p className="text-[10px] font-bold text-[#214079] uppercase tracking-widest mb-2">{eyebrow}</p>
                    <h1 className="text-xl font-bold text-foreground mb-2 tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                        {title}
                    </h1>
                    <p className="text-muted-foreground text-sm mb-7 leading-relaxed">{body}</p>
                    <Link
                        href="/sign-in"
                        className="block w-full py-3 bg-[#214079] hover:bg-[#1A3260] text-white font-bold styled-shape rounded-lg text-sm transition-colors shadow-md shadow-[#214079]/20"
                    >
                        Go to sign in
                    </Link>
                </div>
            </div>
        </main>
    );
};

export default InvitationInvalid;