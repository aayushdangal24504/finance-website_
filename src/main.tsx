import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AuthGate from './components/AuthGate'
import './styles.css'
import './auth.css'
import './receipt.css'
import './list-override.css'
import './search.css'
import './data-loading.css'
import './date-picker.css'
import './mini-empty.css'
import './settings-select.css'

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthGate />
    </QueryClientProvider>
  </React.StrictMode>,
)
