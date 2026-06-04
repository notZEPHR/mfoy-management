'use client'

import React, { useRef, useState } from "react"
import { FileSpreadsheet, Upload, X } from "lucide-react"
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

interface UploaderProps {
    value: File | null
    onChange: (file: File | null) => void
    disabled?: boolean
    accept?: string
    error?: boolean
}

type UploadState = "idle" | "uploading" | "done"

const Uploader = ({ value, onChange, disabled, accept = ".xls,.xlsx", error }: UploaderProps) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [uploadState, setUploadState] = useState<UploadState>("idle")
    const [progress, setProgress] = useState(0)
    const [isDragging, setIsDragging] = useState(false)

    const simulateUpload = () => {
        setUploadState("uploading")
        setProgress(0)

        const interval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval)
                    setUploadState("done")
                    return 100
                }
                return prev + Math.random() * 18 + 6
            })
        }, 300)
    }

    const handleFile = (file: File | null) => {
        if (!file) return
        onChange(file)
        simulateUpload()
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFile(e.target.files?.[0] ?? null)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        if (disabled) return
        handleFile(e.dataTransfer.files?.[0] ?? null)
    }

    const handleRemove = () => {
        onChange(null)
        setUploadState("idle")
        setProgress(0)
        if (inputRef.current) inputRef.current.value = ""
    }

    const formatBytes = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    const isIdle = uploadState === "idle"
    const isUploading = uploadState === "uploading"
    const isDone = uploadState === "done"

    return (
        <div className="w-full">
            <Input
                ref={inputRef}
                type="file"
                accept={accept}
                className="hidden"
                disabled={disabled}
                onChange={handleInputChange}
                aria-label="Upload file"
            />

            {isIdle && (
                <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`
                        w-full h-auto rounded-xl border-2 border-dashed px-6 py-10
                        flex flex-col items-center gap-3 transition-all cursor-pointer
                        ${error
                        ? "border-destructive/60 bg-destructive/5"
                        : isDragging
                            ? "border-[#C4A84C] bg-[#C4A84C]/5"
                            : "border-border hover:border-[#C4A84C]/60 hover:bg-[#C4A84C]/5"
                    }
                    `}
                >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${isDragging ? "bg-[#C4A84C]/15" : "bg-muted"}`}>
                        <Upload className={`h-5 w-5 transition-colors ${isDragging ? "text-[#C4A84C]" : "text-muted-foreground"}`} />
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-medium text-foreground">
                            {isDragging ? "Drop your file here" : "Click to upload or drag & drop"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Excel files only (.xls, .xlsx)</p>
                    </div>
                </Button>
            )}

            {isUploading && (
                <div className="w-full rounded-xl border border-border bg-card px-5 py-4">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-[#C4A84C]/10 flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="h-5 w-5 text-[#C4A84C]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate max-w-[200px]">{value?.name}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{value ? formatBytes(value.size) : ""}</p>
                            <div className="mt-2.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-[#C4A84C] transition-all duration-100 ease-linear"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">Uploading... {Math.min(Math.round(progress), 100)}%</p>
                        </div>
                    </div>
                </div>
            )}

            {isDone && value && (
                <div className="w-full rounded-xl border border-[#C4A84C]/30 bg-[#C4A84C]/5 px-5 py-4">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-[#C4A84C]/15 flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="h-5 w-5 text-[#C4A84C]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate max-w-50">{value.name}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{formatBytes(value.size)}</p>
                            <div className="mt-2 flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Ready to import</p>
                            </div>
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={handleRemove}
                            disabled={disabled}
                            aria-label="Remove file"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Uploader