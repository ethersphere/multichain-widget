import { createRoot } from 'react-dom/client'
import { MultichainWidget } from './src/index'

const root = document.getElementById('root') as HTMLDivElement

// '/relay-api' is proxied by the Vite dev server, which attaches RELAY_API_KEY from .env.local
createRoot(root).render(<MultichainWidget relayApiUrl="/relay-api" />)
