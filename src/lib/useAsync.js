import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from './api'

/**
 * Small data-fetching hook.
 * `fn` runs whenever `key` (a serialisable value) changes, or when reload() is called.
 * `loading` is derived: true until the request for the current key/reload has settled.
 */
export function useAsync(fn, key = '') {
  const [state, setState] = useState({ data: null, error: null, doneKey: null })
  const [nonce, setNonce] = useState(0)
  const fnRef = useRef(fn)
  const reqKey = `${key}#${nonce}`

  useEffect(() => {
    fnRef.current = fn
  })

  useEffect(() => {
    let alive = true
    Promise.resolve()
      .then(() => fnRef.current())
      .then(
        (data) => alive && setState({ data, error: null, doneKey: reqKey }),
        (err) => alive && setState((s) => ({ ...s, error: errorMessage(err), doneKey: reqKey })),
      )
    return () => {
      alive = false
    }
  }, [reqKey])

  const reload = useCallback(() => setNonce((n) => n + 1), [])

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }))
  }, [])

  return { data: state.data, error: state.error, loading: state.doneKey !== reqKey, reload, setData }
}
