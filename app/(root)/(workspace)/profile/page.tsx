import ProfileWrapper from "./_components/profile-wrapper";

const ProfilePage = async (props: PageProps<"/profile">) => {
    const searchParams = await props.searchParams;
    const invitationId = searchParams.invitationId as string | undefined;
    return (
        <div>
            <ProfileWrapper invitationId={invitationId}/>
        </div>
    )
}
export default ProfilePage
