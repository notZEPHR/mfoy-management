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
) => {
    const queryClient = useQueryClient()
    const { activeOrganization } = useOrg()
    const orgId = activeOrganization?.id

    return useMutation({
        mutationFn,
        onMutate: async ({ bookingId }) => {
            toast.success(successMsg)
            await queryClient.cancelQueries({ queryKey: ['bookings', orgId] })
            const previous = queryClient.getQueryData<Booking[]>(['bookings', orgId])
            queryClient.setQueryData<Booking[]>(['bookings', orgId], (old) =>
                old?.map((b) => b.id === bookingId ? { ...b, status: optimisticStatus } : b)
            )
            return { previous }
        },
        onError: (error: Error, _vars, context) => {
            if (context?.previous) {
                queryClient.setQueryData(['bookings', orgId], context.previous)
            }
            toast.error(error.message || errorMsg)
        },
        // onSuccess: () => toast.success(successMsg),
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['bookings', orgId] })
            queryClient.invalidateQueries({ queryKey: ['rooms', orgId] })
        },
    })
}