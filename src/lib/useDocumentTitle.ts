import { useEffect } from 'react'

/** Set the browser tab title to "<page> · FlowBoard" while a screen is shown. */
export function useDocumentTitle(page: string | undefined): void {
  useEffect(() => {
    document.title = page ? `${page} · FlowBoard` : 'FlowBoard'
  }, [page])
}
