import {db} from "@/drizzle";
import {shift} from "@/drizzle/schema/shift-schema";
import {rosterAssignment} from "@/drizzle/schema/roster-assignment-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {and, asc, desc, eq, gte, isNull, lte, or, sql } from "drizzle-orm";

type MutateShift = typeof shift.$inferInsert;

export type Shift = typeof shift.$inferSelect;
export type Receptionist = { id: string; name: string };
/** A shift paired with whoever is currently on its roster (null if unassigned). */
export type RosterEntry = { shiftId: string; shiftName: string; shiftLabel: string | null; staffId: string | null; staffName: string | null };
export type ResolvedReceptionist = { staffId: string; staffName: string };

// ---------------------------------------------------------------- shifts

export const getShifts = (organizationId: string): Promise<Shift[]> =>
    db
        .select()
        .from(shift)
        .where(and(eq(shift.organizationId, organizationId), isNull(shift.deletedAt)))
        .orderBy(asc(shift.sortOrder), asc(shift.name));

export const createShiftAction = async (
    data: Omit<MutateShift, "id" | "organizationId" | "createdBy">,
    organizationId: string,
    userId: string,
) => {
    await db.insert(shift).values({ ...data, organizationId, createdBy: userId });
};

export const updateShiftAction = async (
    shiftId: string,
    data: Partial<Omit<MutateShift, "id" | "organizationId" | "createdBy">>,
    organizationId: string,
) => {
    await db
        .update(shift)
        .set(data)
        .where(and(eq(shift.id, shiftId), eq(shift.organizationId, organizationId)));
};

export const deleteShiftAction = async (shiftId: string, organizationId: string) => {
    await db
        .update(shift)
        .set({ deletedAt: new Date() })
        .where(and(eq(shift.id, shiftId), eq(shift.organizationId, organizationId)));
};

// ---------------------------------------------------------------- receptionists

export const getReceptionists = (organizationId: string): Promise<Receptionist[]> =>
    db
        .select({ id: staff.id, name: staff.name })
        .from(staff)
        .where(and(
            eq(staff.organizationId, organizationId),
            eq(staff.isReceptionist, true),
            eq(staff.status, "active"),
            isNull(staff.deletedAt),
        ))
        .orderBy(asc(staff.name));

// ---------------------------------------------------------------- roster

/** Each shift with the receptionist currently on it (the open-ended assignment). */
export const getCurrentRoster = (organizationId: string): Promise<RosterEntry[]> =>
    db
        .select({
            shiftId: shift.id,
            shiftName: shift.name,
            shiftLabel: shift.label,
            staffId: rosterAssignment.staffId,
            staffName: staff.name,
        })
        .from(shift)
        .leftJoin(
            rosterAssignment,
            and(eq(rosterAssignment.shiftId, shift.id), isNull(rosterAssignment.effectiveTo)),
        )
        .leftJoin(staff, eq(staff.id, rosterAssignment.staffId))
        .where(and(eq(shift.organizationId, organizationId), isNull(shift.deletedAt)))
        .orderBy(asc(shift.sortOrder), asc(shift.name));

/**
 * Who was on a shift on a given date: the assignment whose range covers it. Ranges
 * do not overlap (a reassignment closes the prior one), and ordering by the latest
 * start is a belt-and-braces tie-break. `date` is an ISO yyyy-mm-dd string.
 */
export const resolveReceptionist = async (
    organizationId: string,
    shiftId: string,
    date: string,
): Promise<ResolvedReceptionist | null> => {
    const [row] = await db
        .select({ staffId: rosterAssignment.staffId, staffName: staff.name })
        .from(rosterAssignment)
        .innerJoin(staff, eq(staff.id, rosterAssignment.staffId))
        .where(and(
            eq(rosterAssignment.organizationId, organizationId),
            eq(rosterAssignment.shiftId, shiftId),
            lte(rosterAssignment.effectiveFrom, date),
            or(isNull(rosterAssignment.effectiveTo), gte(rosterAssignment.effectiveTo, date)),
        ))
        .orderBy(desc(rosterAssignment.effectiveFrom))
        .limit(1);

    return row ?? null;
};

/**
 * Puts a receptionist on a shift from `effectiveFrom` (yyyy-mm-dd) onward. The
 * previous open assignment for that shift is closed the day before, so history is
 * preserved and the ranges never overlap.
 */
export const setRosterAssignment = async (
    shiftId: string,
    staffId: string,
    organizationId: string,
    userId: string,
    effectiveFrom: string,
) => {
    await db.transaction(async (tx) => {
        await tx
            .update(rosterAssignment)
            .set({ effectiveTo: sql`${effectiveFrom}::date - 1` })
            .where(and(
                eq(rosterAssignment.organizationId, organizationId),
                eq(rosterAssignment.shiftId, shiftId),
                isNull(rosterAssignment.effectiveTo),
            ));

        await tx.insert(rosterAssignment).values({
            organizationId,
            shiftId,
            staffId,
            effectiveFrom,
            createdBy: userId,
        });
    });
};
