import { useEffect } from 'react'
import Script from 'next/script'
import { useRouter } from 'next/router'
import '../stylesheets/styles.scss'
import '../stylesheets/utils.scss'
import '../stylesheets/reset.scss'
import 'react-dropdown/style.css'
import { pageview, trackingId } from '../lib/gtag'
import { patchDOMForGoogleTranslate } from '../lib/patchDOMForGoogleTranslate'

patchDOMForGoogleTranslate()

function MyApp({ Component, pageProps }) {
  const gaTrackingId = trackingId()

  const router = useRouter()
  useEffect(() => {
    const handleRouteChange = () => {
      pageview({ url: window.location.href, title: document.title })
    }
    router.events.on('routeChangeComplete', handleRouteChange)
    return () => router.events.off('routeChangeComplete', handleRouteChange)
  }, [router.events])

  // When a JS chunk fails to load after a deploy, Next.js's error recovery
  // tries to hard-navigate to the current URL, which the router rejects with
  // this invariant. By the time it fires, history.pushState has already run,
  // so reloading sends the user to the intended destination via a full SSR load.
  useEffect(() => {
    const handleStaleChunkError = (event) => {
      if (
        event.reason?.message?.startsWith(
          'Invariant: attempted to hard navigate to the same URL '
        )
      ) {
        event.preventDefault()
        window.location.reload()
      }
    }
    window.addEventListener('unhandledrejection', handleStaleChunkError)
    return () =>
      window.removeEventListener('unhandledrejection', handleStaleChunkError)
  }, [])

  return (
    <>
      {/* Builds with no measurement ID load no GA at all. */}
      {gaTrackingId && (
        <>
          {/* Defines window.gtag before hydration so events fired on mount are queued.
              The config call sends the first page_view. */}
          <script
            id="gtag-init"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaTrackingId}');`,
            }}
          />
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${gaTrackingId}`}
          />
        </>
      )}
      <Component {...pageProps} />
    </>
  )
}

export default MyApp