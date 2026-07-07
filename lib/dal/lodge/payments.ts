import {db} from "@/drizzle";
import {Payment} from "@/types/utils";
import {payment} from "@/drizzle/schema/payment-schema";
import {eq, and, isNull, desc, lt, gte } from "drizzle-orm";

type QueryPayment = Payment;

export const getPaymentAction = async (organizationId: string, year: number, month: number): Promise<QueryPayment[]> => {
    const startOfMonth = new Date(year, month - 1, 1);
    const startOfNextMonth = new Date(year, month, 1);

    return db
        .select()
        .from(payment)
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