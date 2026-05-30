// import AuthForm from "@/app/(auth)/_components/auth-form";
// import {requireNoAuth} from "@/lib/server/user-authentication";
//
// const SignUp = async (props: PageProps<"/sign-up">) => {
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
// export default SignUp

import AuthForm from "@/app/(auth)/_components/auth-form";

const SignUp = async () => {
    return (
        <main>
            <AuthForm type="sign-up"/>
        </main>
    )
}
export default SignUp
