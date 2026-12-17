import { GetQuoteParameters, Quote, QuoteBody } from '@relayprotocol/relay-sdk'
import { Objects, System } from 'cafe-utility'

const MAX_RETRIES = 10

// v3 error codes worth retrying: the route may appear on the next attempt
const RETRYABLE_ERROR_CODES = ['NO_INTERNAL_SWAP_ROUTES_FOUND']

class RelayQuoteError extends Error {
    constructor(
        message: string,
        public readonly errorCode: string | undefined,
        public readonly requestId: string | undefined
    ) {
        super(message)
    }
}

export async function getRelayQuoteWithRetries(
    relayApiUrl: string,
    quoteConfiguration: GetQuoteParameters & Pick<QuoteBody, 'topupGas' | 'topupGasAmount'>
): Promise<Quote | null> {
    // translate SDK param names → raw API param names
    // /quote/v3 rejects unknown fields, typing the body as QuoteBody keeps it in line with the API schema
    const body: QuoteBody = {
        user: quoteConfiguration.user!,
        recipient: quoteConfiguration.recipient,
        originChainId: quoteConfiguration.chainId,
        destinationChainId: quoteConfiguration.toChainId,
        originCurrency: quoteConfiguration.currency,
        destinationCurrency: quoteConfiguration.toCurrency,
        amount: quoteConfiguration.amount!,
        tradeType: quoteConfiguration.tradeType,
        topupGas: quoteConfiguration.topupGas,
        topupGasAmount: quoteConfiguration.topupGasAmount,
        explicitDeposit: true,
        useDepositAddress: false
    }

    for (let attempts = 0; attempts < MAX_RETRIES; attempts++) {
        try {
            // relayApiUrl points to a proxy which attaches the API key, the key never reaches the browser
            const response = await fetch(`${relayApiUrl}/quote/v3`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(30_000)
            })
            if (!response.ok) {
                const errorBody = await response.json().catch(() => ({}))
                throw new RelayQuoteError(
                    errorBody?.message || `Quote request failed: ${response.status} ${response.statusText}`,
                    errorBody?.errorCode,
                    errorBody?.requestId
                )
            }
            return (await response.json()) as Quote
        } catch (error: unknown) {
            const retryable =
                (error instanceof RelayQuoteError &&
                    error.errorCode !== undefined &&
                    RETRYABLE_ERROR_CODES.includes(error.errorCode)) ||
                Objects.errorMatches(error, 'no routes found')
            if (!retryable) {
                throw error
            }
            await System.sleepMillis(500)
        }
    }
    return null
}
