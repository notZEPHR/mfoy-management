'use client'

import React, { useEffect, useRef, useState } from "react"
import { File as FileIcon, FileSpreadsheet, FileText, ImageIcon, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Image from "next/image"

interface UploaderProps {
    value: File | string | null   // string = existing URL from server (edit mode)
    onChange: (file: File | string | null) => void
    disabled?: boolean
    accept?: string
    description?: string
    error?: boolean
    // Shown in place of "Ready" when a picked file was rejected (e.g. the wrong
    // import template), so the chip itself signals the problem, not just a toast.
    errorMessage?: string
    // Fires true while the progress bar runs and false once it settles, so a
    // parent can hold its submit/import action until the bar finishes.
    onUploadingChange?: (uploading: boolean) => void
}

type UploadState = "idle" | "uploading" | "done"

function FilePreviewIcon({ file, preview, className }: {
    file?: File | null
    preview: string | null
    className?: string
}) {
    if (preview) {
        return (
            <Image
                src={preview}
                alt="preview"
                fill
                unoptimized
                className="object-cover"
            />
        )
    }
    if (!file) return <FileIcon className={className} />
    if (file.type.startsWith("image/"))                                                              return <ImageIcon className={className} />
    if (file.type.includes("spreadsheet") || file.type.includes("excel") || file.name.match(/\.xlsx?$/i)) return <FileSpreadsheet className={className} />
    if (file.type === "application/pdf" || file.name.endsWith(".pdf"))                               return <FileText className={className} />
    return <FileIcon className={className} />
}

function getInitialState(value: File | string | null): { state: UploadState; preview: string | null } {
    if (typeof value === "string" && value.length > 0) return { state: "done",  preview: value }
    if (value instanceof File)                          return { state: "done",  preview: value.type.startsWith("image/") ? URL.createObjectURL(value) : null }
    return                                                     { state: "idle",  preview: null }
}

const Uploader = ({
                      value,
                      onChange,
                      disabled,
                      accept,
                      description = "Any file",
                      error,
                      errorMessage,
                      onUploadingChange,
                  }: UploaderProps) => {
    const inputRef = useRef<HTMLInputElement>(null)

    const initial = getInitialState(value)
    const [uploadState, setUploadState] = useState<UploadState>(initial.state)
    const [progress, setProgress]       = useState(0)
    const [isDragging, setIsDragging]   = useState(false)
    const [preview, setPreview]         = useState<string | null>(initial.preview)

    // Report the uploading state to the parent on every transition. Held in a
    // ref so an inline callback prop doesn't make the effect re-run each render;
    // it fires only when uploadState actually changes.
    const onUploadingChangeRef = useRef(onUploadingChange)
    useEffect(() => { onUploadingChangeRef.current = onUploadingChange })
    useEffect(() => { onUploadingChangeRef.current?.(uploadState === "uploading") }, [uploadState])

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
        // Ignore new files while the parent is busy or a progress bar is still
        // running — prevents re-entry that would stack intervals mid-upload.
        if (disabled || uploadState === "uploading") return
        onChange(file)
        if (file.type.startsWith("image/")) setPreview(URL.createObjectURL(file))
        simulateUpload()
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFile(e.target.files?.[0] ?? null)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        if (disabled || uploadState === "uploading") return
        handleFile(e.dataTransfer.files?.[0] ?? null)
    }

    const handleRemove = () => {
        onChange(null)
        setUploadState("idle")
        setProgress(0)
        setPreview(null)
        if (inputRef.current) inputRef.current.value = ""
    }

    const formatBytes = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    // Derive display name and size from either a File or a URL string
    const displayName = value instanceof File ? value.name : typeof value === "string" ? value.split("/").pop() ?? "Current file" : ""
    const displaySize = value instanceof File ? formatBytes(value.size) : null

    const isIdle      = uploadState === "idle"
    const isUploading = uploadState === "uploading"
    const isDone      = uploadState === "done"

    // While the progress bar runs the uploader locks itself, on top of any
    // parent-driven disabled state, so no control responds mid-upload.
    const busy = disabled || isUploading

    return (
        <div className="w-full">
            <Input
                ref={inputRef}
                type="file"
                accept={accept}
                className="hidden"
                disabled={busy}
                onChange={handleInputChange}
                aria-label="Upload file"
            />

            {isIdle && (
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => inputRef.current?.click()}
                    onDragOver={e => { if (busy) return; e.preventDefault(); setIsDragging(true) }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`
                        w-full h-auto styled-shape rounded-lg border-2 border-dashed px-6 py-10
                        flex flex-col items-center gap-3 transition-all cursor-pointer
                        ${error
                        ? "border-destructive/60 bg-destructive/5"
                        : isDragging
                            ? "border-[#214079] bg-[#214079]/5"
                            : "border-border hover:border-[#214079]/60 hover:bg-[#214079]/5"
                    }
                    `}
                >
                    <div className={`w-11 h-11 styled-shape rounded-lg flex items-center justify-center transition-colors ${isDragging ? "bg-[#214079]/15" : "bg-muted"}`}>
                        <Upload className={`h-5 w-5 transition-colors ${isDragging ? "text-[#214079]" : "text-muted-foreground"}`} />
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-medium text-foreground">
                            {isDragging ? "Drop your file here" : "Click to upload or drag & drop"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">{description}</p>
                    </div>
                </Button>
            )}

            {isUploading && value instanceof File && (
                <div className="w-full styled-shape rounded-lg border border-border bg-card px-5 py-4">
                    <div className="flex items-center gap-4">
                        <div className="relative w-15 h-15 rounded-lg bg-[#214079]/10 flex items-center justify-center shrink-0 overflow-hidden">
                            <FilePreviewIcon file={value} preview={preview} className="h-10 w-10 text-[#214079]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate max-w-50">{displayName}</p>
                            {displaySize && <p className="text-xs text-muted-foreground mt-0.5">{displaySize}</p>}
                            <div className="mt-2.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-[#214079] transition-all duration-100 ease-linear"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">Uploading... {Math.min(Math.round(progress), 100)}%</p>
                        </div>
                    </div>
                </div>
            )}

            {isDone && value && (
                <div className={`w-full styled-shape rounded-lg border px-5 py-4 ${error ? "border-destructive/40 bg-destructive/5" : "border-[#214079]/30 bg-[#214079]/5"}`}>
                    <div className="flex items-center gap-4">
                        <div className={`relative w-15 h-15 rounded-lg shrink-0 overflow-hidden flex items-center justify-center ${error ? "bg-destructive/15" : "bg-[#214079]/15"}`}>
                            <FilePreviewIcon
                                file={value instanceof File ? value : null}
                                preview={preview}
                                className={`h-10 w-10 ${error ? "text-destructive" : "text-[#214079]"}`}
                            />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate max-w-50">{displayName}</p>
                            {displaySize && <p className="text-xs text-muted-foreground mt-0.5">{displaySize}</p>}
                            <div className="mt-2 flex items-center gap-1.5">
                                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${error ? "bg-destructive" : "bg-emerald-500"}`} />
                                <p className={`text-xs font-medium ${error ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}`}>
                                    {error
                                        ? (errorMessage ?? "File not accepted")
                                        : (typeof value === "string" ? "Current file" : "Ready")}
                                </p>
                            </div>
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={handleRemove}
                            disabled={busy}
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