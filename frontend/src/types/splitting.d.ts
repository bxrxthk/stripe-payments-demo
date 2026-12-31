declare module 'splitting' {
  interface Options {
    target?: Element | string | Element[]
    by?: 'chars' | 'words' | 'lines' | string
    key?: string
  }
  interface Result {
    el: HTMLElement
    chars?: HTMLElement[]
    words?: HTMLElement[]
  }
  function Splitting(opts?: Options): Result[]
  export default Splitting
}
