// import AuthForm from "@/app/(auth)/_components/auth-form";
// import {requireNoAuth} from "@/lib/server/user-authentication";
//
// const SignIn = async (props: PageProps<"/sign-in">) => {
//     await requireNoAuth()
//     const searchParams = await props.searchParams;
//     const invitationId = searchParams.invitationId as string | undefined;
//
//     return (
//         <main>
//             <AuthForm
//                 invitationId={invitationId}
//             />
//         </main>
//     )
// }
// export default SignIn

import AuthForm from "@/app/(auth)/_components/auth-form";

const SignIn = async () => {
    return (
        <main>
            <AuthForm type="sign-in"/>
        </main>
    )
}
export default SignIn
