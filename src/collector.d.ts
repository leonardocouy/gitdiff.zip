declare module 'virtual:gitdiff-collector' {
  const source: string
  export default source
}

interface ImportMetaEnv {
  readonly WORDMARK: string
  readonly PAGE_HEADERS: [string, string][]
}
