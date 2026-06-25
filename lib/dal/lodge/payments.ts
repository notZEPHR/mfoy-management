import {db} from "@/drizzle";
import {Payment} from "@/types/utils";
import {payment} from "@/drizzle/schema/payment-schema";
import {eq, and, isNull } from "drizzle-orm";

type QueryPayment = Payment;

export const getPaymentAction = async (organizationId: string): Promise<QueryPayment[]> => {
    return db
        .select()
        .from(payment)
        .where(
            and(
                eq(payment.organizationId, organizationId),
                isNull(payment.deletedAt)
            )
        )
}