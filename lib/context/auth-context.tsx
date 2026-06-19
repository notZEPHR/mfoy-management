"use client"

import { createContext, useContext, ReactNode } from "react"
import { authClient } from "@/lib/auth/auth-client"

type Session = typeof authClient.$Infer.Session

interface AuthContextType {
    session: Session | null
    isPending: boolean
    signIn: typeof authClient.signIn.email
    signUp: typeof authClient.signUp.email
    sendVerificationEmail: typeof authClient.sendVerificationEmail
    requestPasswordReset: typeof authClient.requestPasswordReset
    resetPassword: typeof authClient.resetPassword,
    checkSlug: typeof authClient.organization.checkSlug,
    organizationCreate: typeof authClient.organization.create,
    passkeySignIn: typeof authClient.signIn.passkey,
    addUserPasskey: typeof authClient.passkey.addPasskey,
    removeUserPasskey: typeof authClient.passkey.deletePasskey,
    changePassword : typeof authClient.changePassword,
    enableTwoFactor: typeof authClient.twoFactor.enable,
    disableTwoFactor: typeof authClient.twoFactor.disable,
    verifyTwoFactor: typeof authClient.twoFactor.verifyTotp,
    verifyBackupCode: typeof authClient.twoFactor.verifyBackupCode,
    updateUser: typeof authClient.updateUser,
    changeEmail: typeof authClient.changeEmail,
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const { data: session, isPending } = authClient.useSession()

    const signOut = async () => {
        await authClient.signOut()
    }

    return (
        <AuthContext.Provider value={{
            session,
            isPending,
            signIn: authClient.signIn.email,
            signUp: authClient.signUp.email,
            sendVerificationEmail: authClient.sendVerificationEmail,
            requestPasswordReset: authClient.requestPasswordReset,
            resetPassword: authClient.resetPassword,
            checkSlug: authClient.organization.checkSlug,
            organizationCreate: authClient.organization.create,
            passkeySignIn: authClient.signIn.passkey,
            addUserPasskey: authClient.passkey.addPasskey,
            removeUserPasskey: authClient.passkey.deletePasskey,
            changePassword: authClient.changePassword,
            enableTwoFactor: authClient.twoFactor.enable,
            disableTwoFactor: authClient.twoFactor.disable,
            verifyTwoFactor: authClient.twoFactor.verifyTotp,
            verifyBackupCode: authClient.twoFactor.verifyBackupCode,
            updateUser: authClient.updateUser,
            changeEmail: authClient.changeEmail,
            signOut,
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) throw new Error("useAuth must be used within an AuthProvider")
    return context
}