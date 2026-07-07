import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useOrg } from "@/lib/context/org-context"
import { Booking, BookingStatus } from "@/types/utils"

type StatusMutationArgs = { bookingId?: string; roomId?: string; guestName?: string }

export const useBookingStatusMutation = (
    mutationFn: (args: StatusMutationArgs) => Promise<unknown>,
    optimisticStatus: BookingStatus,
    successMsg: string,
    errorMsg: string,
    year: number,
    month: number,
) => {
    const queryClient = useQueryClient()
    const { activeOrganization } = useOrg()
    const orgId = activeOrganization?.id

    return useMutation({
        mutationFn,
        onMutate: async ({ bookingId }) => {
            toast.success(successMsg)
            await queryClient.cancelQueries({ queryKey: ['bookings', orgId, year, month] })
            const previous = queryClient.getQueryData<Booking[]>(['bookings', orgId, year, month])
            queryClient.setQueryData<Booking[]>(['bookings', orgId, year, month], (old) =>
                old?.map((b) => b.id === bookingId ? { ...b, status: optimisticStatus } : b)
            )
            return { previous }
        },
        onError: (error: Error, _vars, context) => {
            if (context?.previous) {
                queryClient.setQueryData(['bookings', orgId, year, month], context.previous)
            }
            toast.error(error.message || errorMsg)
        },
        // onSuccess: () => toast.success(successMsg),
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['bookings', orgId, year, month] })
            queryClient.invalidateQueries({ queryKey: ['rooms', orgId] })
            queryClient.invalidateQueries({ queryKey: ['activities', orgId] })
        },
    })
}