import '../stylesheets/styles.scss'
import '../stylesheets/utils.scss'
import '../stylesheets/reset.scss'
import 'react-dropdown/style.css'
import { patchDOMForGoogleTranslate } from '../lib/patchDOMForGoogleTranslate'

patchDOMForGoogleTranslate()

function MyApp({ Component, pageProps }) {
  return <Component {...pageProps} />
}

export default MyApp