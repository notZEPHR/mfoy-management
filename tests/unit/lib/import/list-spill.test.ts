import ExcelJS from "exceljs"

/**
 * The template generator lives inside a client component, so rather than render
 * it, this reproduces the one piece of logic worth pinning: a list validation
 * stays inline while short, and spills to a hidden reference sheet once it would
 * exceed Excel's 255-character inline cap. Kept in lockstep with the component.
 */
const buildListFormula = (workbook: ExcelJS.Workbook, options: string[]): string => {
    const inline = `"${options.join(",")}"`
    if (inline.length <= 255) return inline

    const refs = workbook.addWorksheet("refs", { state: "veryHidden" })
    const letter = refs.getColumn(1).letter
    options.forEach((option, i) => {
        const cell = refs.getRow(i + 1).getCell(1)
        cell.numFmt = "@"
        cell.value = option
    })
    return `refs!$${letter}$1:$${letter}$${options.length}`
}

describe("template list validation spill", () => {
    it("keeps a short option set inline", () => {
        const workbook = new ExcelJS.Workbook()
        const formula = buildListFormula(workbook, ["completed", "pending"])

        expect(formula).toBe('"completed,pending"')
        expect(workbook.getWorksheet("refs")).toBeUndefined()
    })

    it("spills a long option set to a hidden reference range", () => {
        const workbook = new ExcelJS.Workbook()
        // 40 names of ~15 chars each blows past the 255-char inline limit.
        const options = Array.from({ length: 40 }, (_, i) => `Product Name ${i}`)

        const formula = buildListFormula(workbook, options)

        expect(formula).toBe(`refs!$A$1:$A$${options.length}`)
        const refs = workbook.getWorksheet("refs")
        expect(refs).toBeDefined()
        expect(refs!.state).toBe("veryHidden")
        expect(refs!.getRow(1).getCell(1).value).toBe("Product Name 0")
        expect(refs!.getRow(40).getCell(1).value).toBe("Product Name 39")
    })
})
