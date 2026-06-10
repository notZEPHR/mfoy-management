import OnboardingCard from "@/app/(auth)/onboarding/_components/onboarding-card";
import { redirect } from "next/navigation";

const Page = async (props: PageProps<"/onboarding">) => {
    const params = await props.searchParams
    const name = params.name as string
    const type = params.type as string

    if (!name || !type) redirect("/sign-in")

    return (
        <OnboardingCard
            organizationName={name}
            organizationType={type}
        />
    )
}
export default Page
