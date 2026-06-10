import { redirect } from "next/navigation";
import PasswordResetForm from "./_components/password-reset-form";

const PasswordReset = async (props: PageProps<"/password-reset">) => {
    const params = await props.searchParams;
    const token = params.token as string

    if (!token) {
        redirect("/forgot-password")
    }
    return (
        <PasswordResetForm token={token}/>
    );
}
export default PasswordReset
