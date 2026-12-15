import { QueryClient } from "@tanstack/react-query"

export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: (n, e) => n < 2 && !(e as { status?: number }).status } } })
