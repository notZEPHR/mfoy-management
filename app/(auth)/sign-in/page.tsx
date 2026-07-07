import AuthForm from "@/app/(auth)/_components/auth-form";

const SignIn = async (props: PageProps<"/sign-in">) => {
    const searchParams = await props.searchParams;
    const invitationId = searchParams.invitationId as string | undefined;
    const organizationId = searchParams.organizationId as string | undefined;

    return (
        <main>
            <AuthForm
                type="sign-in"
                organizationId={organizationId}
                invitationId={invitationId}
            />
        </main>
    )
}
export default SignIn

// import AuthForm from "@/app/(auth)/_components/auth-form";
//
// const SignIn = async () => {
//     return (
//         <main>
//             <AuthForm type="sign-in"/>
//         </main>
//     )
// }
// export default SignIn
