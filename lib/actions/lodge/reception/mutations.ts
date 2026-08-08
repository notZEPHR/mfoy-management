'use server'

import {
    createShiftAction,
    updateShiftAction,
    deleteShiftAction,
    setRosterAssignment,
} from "@/lib/dal/lodge/reception";
import {toDateInputValue} from "@/lib/utils";
import {requirePermission} from "@/lib/permissions/resolve";

type ShiftInput = { name: string; label?: string | null; sortOrder?: number };

export const createShift = async (data: ShiftInput) => {
    const {organizationId, userId} = await requirePermission("reception", "edit");
    if (!data.name?.trim()) throw new Error("A shift name is required.");
    return createShiftAction(
        { name: data.name.trim(), label: data.label ?? null, sortOrder: data.sortOrder ?? 0 },
        organizationId,
        userId,
    );
};

export const updateShift = async (shiftId: string, data: ShiftInput) => {
    const {organizationId} = await requirePermission("reception", "edit");
    if (!data.name?.trim()) throw new Error("A shift name is required.");
    return updateShiftAction(
        shiftId,
        { name: data.name.trim(), label: data.label ?? null, sortOrder: data.sortOrder ?? 0 },
        organizationId,
    );
};

export const removeShift = async (shiftId: string) => {
    const {organizationId} = await requirePermission("reception", "edit");
    return deleteShiftAction(shiftId, organizationId);
};

/**
 * Assign a receptionist to a shift. Defaults to taking effect today (in the
 * lodge's local timezone), which is what "who's on this shift now" means.
 */
export const assignReceptionist = async (
    shiftId: string,
    staffId: string,
    effectiveFrom?: string,
) => {
    const {organizationId, userId} = await requirePermission("reception", "edit");
    if (!shiftId || !staffId) throw new Error("A shift and a receptionist are required.");
    const from = effectiveFrom ?? toDateInputValue(new Date());
    return setRosterAssignment(shiftId, staffId, organizationId, userId, from);
};
