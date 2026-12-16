import { createRoot } from 'react-dom/client'
import { i18nReady } from './locales'
import { storedCredential } from './auth/credential'
import { prefetchTransport } from './api/client'
import Root from './app/Root'
import './styles/index.scss'

const root = document.getElementById('root')
if (!root) throw new Error('App root is missing')

// Start loading the HTTP client before React restores an existing session.
if (storedCredential()) prefetchTransport()
void i18nReady.then(() => createRoot(root).render(<Root />))
