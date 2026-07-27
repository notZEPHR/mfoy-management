import {db} from "@/drizzle";
import {Payment} from "@/types/utils";
import {payment} from "@/drizzle/schema/payment-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {eq, and, isNull, desc, lt, gte } from "drizzle-orm";

type QueryPayment = Payment;

export const getPaymentAction = async (organizationId: string, year: number, month: number): Promise<QueryPayment[]> => {
    const startOfMonth = new Date(year, month - 1, 1);
    const startOfNextMonth = new Date(year, month, 1);

    return db
        .select({
            id: payment.id,
            organizationId: payment.organizationId,
            bookingId: payment.bookingId,
            date: payment.date,
            guestName: payment.guestName,
            amount: payment.amount,
            method: payment.method,
            handledByStaffId: payment.handledByStaffId,
            deletedAt: payment.deletedAt,
            createdBy: payment.createdBy,
            createdAt: payment.createdAt,
            handledByName: staff.name,
        })
        .from(payment)
        .leftJoin(staff, eq(payment.handledByStaffId, staff.id))
        .where(
            and(
                eq(payment.organizationId, organizationId),
                isNull(payment.deletedAt),
                gte(payment.date, startOfMonth),
                lt(payment.date, startOfNextMonth),
            )
        )
        .orderBy(desc(payment.date))
}