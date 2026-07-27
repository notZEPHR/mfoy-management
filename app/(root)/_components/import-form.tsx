'use client'

import {useState} from "react";
import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {ImportSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldSet} from "@/components/ui/field";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import Uploader from "@/components/uploader";
import DownloadTemplateButton from "@/components/download-template-button";
import {useNetwork} from "@/components/providers/network-provider";

type ImportFormValues = z.input<typeof ImportSchema>
type RoomOption = { number: string; price: number }

type ColumnValidation = {
    column: number
    type: "list" | "date"
    options?: string[]
}


interface ImportFormProps {
    headers: string[];
    fileName: string;
    sheetName?: string;
    validations?: ColumnValidation[];
    rooms?: RoomOption[];
    roomColumn?: number;
    checkInColumn?: number;
    checkOutColumn?: number;
    nightsColumn?: number;
    amountColumn?: number;
}

const ImportForm = ({ headers, fileName, sheetName, validations, rooms, roomColumn, checkInColumn, checkOutColumn, nightsColumn, amountColumn }: ImportFormProps) => {
    const {isOnline} = useNetwork()

    const { control, formState: {isSubmitting}, handleSubmit } = useForm<ImportFormValues>({
        resolver: zodResolver(ImportSchema),
        defaultValues: {
            file: null
        }
    })

    const file = useWatch({ control, name: "file" })
    const [uploading, setUploading] = useState(false)

    const onImport = (values: ImportFormValues) => {
        return values
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onImport)} className="flex flex-col items-end">
                <Field className="w-fit">
                    <DownloadTemplateButton
                        headers={headers}
                        filename={fileName}
                        sheetName={sheetName}
                        validations={validations}
                        rooms={rooms}
                        roomColumn={roomColumn}
                        checkInColumn={checkInColumn}
                        checkOutColumn={checkOutColumn}
                        nightsColumn={nightsColumn}
                        amountColumn={amountColumn}
                    />
                </Field>
                <FieldGroup>
                    <FieldSet>
                        <Controller
                            name="file"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <Uploader
                                        value={field.value}
                                        accept=".xls,.xlsx"
                                        description="Excel files only"
                                        onChange={field.onChange}
                                        onUploadingChange={setUploading}
                                        disabled={isSubmitting}
                                        error={fieldState.invalid}
                                    />
                                    {fieldState.invalid && (
                                        <FieldError
                                            id="file-error"
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                </Field>
                            )}
                        />
                    </FieldSet>
                </FieldGroup>
                <Field className="flex flex-col items-end gap-3 pt-4">
                    <Button
                        type="submit"
                        disabled={isSubmitting || !file || !isOnline || uploading}
                        data-disabled={isSubmitting}
                        className="styled-shape w-full py-5 mt-3 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Import data"}
                    </Button>
                    {!isOnline && (
                        <p className="text-xs text-yellow-600 font-medium">
                            You must be online to perform this action
                        </p>
                    )}
                </Field>
            </form>
        </div>
    )
}
export default ImportForm
