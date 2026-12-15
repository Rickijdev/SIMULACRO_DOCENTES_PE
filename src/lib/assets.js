// La versión portátil almacena los mismos recursos dentro del HTML.
export const asset = path => window.__AULA_ASSETS__?.[path] ?? path
