import { DUROODS } from './duroods'

export const SITE_DUROODS = DUROODS.filter((d) => !d.names).map((d) => ({ id: d.id, title: d.name, htmlUrl: `/duroods/${d.id}.html`, pdfUrl: `/duroods/${d.id}.pdf` }))
