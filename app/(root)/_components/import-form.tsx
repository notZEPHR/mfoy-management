'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {ImportSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldSet} from "@/components/ui/field";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import Uploader from "@/components/uploader";
import DownloadTemplateButton from "@/components/download-template-button";

type ImportFormValues = z.input<typeof ImportSchema>

interface ImportFormProps {
    headers: string[];
    fileName: string;
    sheetName?: string;
}

const ImportForm = ({ headers, fileName, sheetName }: ImportFormProps) => {
    const { control, formState: {isSubmitting}, handleSubmit } = useForm<ImportFormValues>({
        resolver: zodResolver(ImportSchema),
        defaultValues: {
            file: null
        }
    })

    const file = useWatch({ control, name: "file" })

    const onImport = (values: ImportFormValues) => {
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onImport)} className="flex flex-col items-end">
                <Field className="w-fit">
                    <DownloadTemplateButton
                        headers={headers}
                        filename={fileName}
                        sheetName={sheetName}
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
                <Field>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !file}
                        data-disabled={isSubmitting}
                        className="w-full py-3 mt-3 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Import data"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default ImportForm
