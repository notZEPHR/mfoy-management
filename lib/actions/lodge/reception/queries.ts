'use server'

import {
    getShifts,
    getReceptionists,
    getCurrentRoster,
    resolveReceptionist,
    type Shift,
    type Receptionist,
    type RosterEntry,
    type ResolvedReceptionist,
} from "@/lib/dal/lodge/reception";
import {requirePermission} from "@/lib/permissions/resolve";

export const listShifts = async (): Promise<Shift[]> => {
    const {organizationId} = await requirePermission("reception", "view");
    return getShifts(organizationId);
};

export const listReceptionists = async (): Promise<Receptionist[]> => {
    const {organizationId} = await requirePermission("reception", "view");
    return getReceptionists(organizationId);
};

export const getRoster = async (): Promise<RosterEntry[]> => {
    const {organizationId} = await requirePermission("reception", "view");
    return getCurrentRoster(organizationId);
};

/** Used by the booking form to preview who a shift + date resolves to. */
export const resolveShiftReceptionist = async (
    shiftId: string,
    date: string,
): Promise<ResolvedReceptionist | null> => {
    const {organizationId} = await requirePermission("reception", "view");
    return resolveReceptionist(organizationId, shiftId, date);
};
