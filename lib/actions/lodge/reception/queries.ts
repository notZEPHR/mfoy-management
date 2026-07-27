'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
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
import {Roles} from "@/types/utils";

const assertManager = (role: Roles) => {
    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized");
};

export const listShifts = async (role: Roles): Promise<Shift[]> => {
    const {organizationId} = await apiAuthentication();
    assertManager(role);
    return getShifts(organizationId);
};

export const listReceptionists = async (role: Roles): Promise<Receptionist[]> => {
    const {organizationId} = await apiAuthentication();
    assertManager(role);
    return getReceptionists(organizationId);
};

export const getRoster = async (role: Roles): Promise<RosterEntry[]> => {
    const {organizationId} = await apiAuthentication();
    assertManager(role);
    return getCurrentRoster(organizationId);
};

/** Used by the booking form to preview who a shift + date resolves to. */
export const resolveShiftReceptionist = async (
    shiftId: string,
    date: string,
    role: Roles,
): Promise<ResolvedReceptionist | null> => {
    const {organizationId} = await apiAuthentication();
    assertManager(role);
    return resolveReceptionist(organizationId, shiftId, date);
};
