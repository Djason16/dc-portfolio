import { PDFDocument } from 'pdf-lib'
import { cvDescription, cvKeywords, cvTitle } from '@/utils/cvSeo'

// The last CV described, kept in memory: a CV sent from the admin gets a new file name, so it is described once
let described: { key: string, file: Buffer } | null = null

/*
 * The CV with its title, author, description, keywords and language written in the PDF: what Google and AI assistants read
 * of a PDF besides its text. The pages are not touched; a PDF that cannot be changed (protected...) is served as it is.
 */
export const CvHelper = {
    async describe(fileName: string, file: Buffer, name: string, area: string) {
        const key = `${fileName}|${name}|${area}`
        if (described?.key === key) return described.file
        let result = file
        try {
            const pdf = await PDFDocument.load(file, { updateMetadata: false })
            pdf.setTitle(cvTitle(name), { showInWindowTitleBar: true })
            pdf.setAuthor(name)
            pdf.setSubject(cvDescription(name))
            pdf.setKeywords([cvKeywords(area).join(', ')])
            pdf.setLanguage('fr-FR')
            result = Buffer.from(await pdf.save())
        } catch (error) {
            console.warn('CV served without its description:', (error as Error).message)
        }
        described = { key, file: result }
        return result
    },
}
