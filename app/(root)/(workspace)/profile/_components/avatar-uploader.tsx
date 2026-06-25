import {getAvatarFallback} from "@/lib/utils";
import { Camera } from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import {Skeleton} from "@/components/ui/skeleton";
import {Input} from "@/components/ui/input";

interface AvatarUploaderProps {
    value: File | string | null | undefined
    onChange: (value: File | null) => void
    name: string
    email: string
    disabled?: boolean
    loading?: boolean
    invalid?: boolean
    error?: string
}

const AvatarUploader = ({ value, onChange, name, email, disabled, loading, invalid, error }: AvatarUploaderProps) => {
    const [preview, setPreview] = useState<string | null>(null)

    useEffect(() => {
        if (value instanceof File) {
            const url = URL.createObjectURL(value)
            setPreview(url)
            return () => URL.revokeObjectURL(url)
        }
        if (typeof value === "string" && value) {
            setPreview(value)
            return
        }
        setPreview(null)
    }, [value])

    if (loading) {
        return (
            <div className="flex items-center gap-4 mb-2">
                <Skeleton className="h-20 w-20 styled-shape rounded-lg"/>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-40"/>
                    <Skeleton className="h-3 w-28"/>
                </div>
            </div>
        )
    }

    return (
        <div className="flex items-center gap-4 mb-2">
            <label
                htmlFor="avatar-upload"
                className={`relative h-20 w-20 bg-muted styled-shape rounded-lg shadow-md overflow-hidden flex items-center justify-center group ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${invalid ? "ring-2 ring-red-500" : ""}`}
            >
                {preview ? (
                    <Image src={preview} alt={name} fill sizes="80px" className="object-cover" loading="eager" />
                ) : (
                    <span className="text-3xl font-bold">{getAvatarFallback(name)}</span>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera size={18} className="text-white" />
                </div>
                <Input
                    id="avatar-upload"
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    disabled={disabled}
                    aria-label="user-profile-image"
                    onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) onChange(file)
                        e.target.value = ""
                    }}
                />
            </label>
            <div>
                <p className="text-sm font-semibold text-foreground">{name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{email}</p>
                {invalid && error && <p className="text-xs text-red-500 mt-1">{error}</p>}
            </div>
        </div>
    )
}
export default AvatarUploader
