export interface Piece {
  // What it does, in plain words. Unique across the list.
  name: string
  kind: string
}

export interface Group {
  name: string
  type: string
  pieces: Piece[]
}

export interface SourceFile {
  name: string
  // The type of the resource it asks for, which sets its colour.
  type: string
  code: string
  makes: Group[]
}

// Each kind sits under the same type as in Launchpad. The colours are in blog.css.
const group =
  (name: string, type: string) =>
  (...pieces: [name: string, kind: string][]): Group => ({
    name,
    type,
    pieces: pieces.map(([name, kind]) => ({ name, kind })),
  })
export const compute = group('Compute', 'app')
export const data = group('Data stores', 'data')
export const messaging = group('Messaging', 'workflow')
export const networking = group('Networking', 'network')
export const security = group('Security', 'security')
export const monitoring = group('Monitoring', 'watch')
