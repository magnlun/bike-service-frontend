import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { QraftContext, requestFn } from '@openapi-qraft/react'

export function getContext() {
  const queryClient = new QueryClient()
  return {
    queryClient,
  }
}

export function Provider({
  children,
  queryClient,
}: {
  children: React.ReactNode
  queryClient: QueryClient
}) {
  return (
    <QraftContext.Provider
      value={{
        baseUrl: 'http://localhost:8000/api',
        requestFn: async (requestSchema, requestInfo) => {
          return requestFn(requestSchema, {
            ...requestInfo,
            baseUrl: 'http://localhost:8000/api',
          })
        },
        queryClient,
      }}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </QraftContext.Provider>
  )
}
