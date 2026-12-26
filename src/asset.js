// Local and Android builds use "/", while Pages serves under the repo name.
const base=import.meta.env?.BASE_URL??'/'
export const asset=path=>base+path
