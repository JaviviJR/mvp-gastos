// Importación tal como la devuelve la API (GET /api/imports).
export interface ImportRecord {
  id: number
  // Fecha y hora con zona (ISO 8601).
  importedAt: string
  filename: string
  periodFrom: string
  periodTo: string
  newCount: number
  autoCategorizedCount: number
  duplicateCount: number
}

// Respuesta de POST /api/imports: la importación y lo que solo se sabe al subir el fichero.
export interface ImportSummary extends ImportRecord {
  pendingCount: number
  balance: string
}
