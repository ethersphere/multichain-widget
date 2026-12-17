import { darkTheme, RainbowKitProvider } from '@rainbow-me/rainbowkit'
import '@rainbow-me/rainbowkit/styles.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MultichainLibrary, MultichainLibrarySettings } from '@upcoming/multichain-library'
import { Objects } from 'cafe-utility'
import { WagmiProvider } from 'wagmi'
import { config, DEFAULT_RELAY_API_URL, resolveRelayApiUrl } from './Config'
import { Intent } from './Intent'
import { getDefaultHooks, MultichainHooks } from './MultichainHooks'
import { MultichainMode } from './MultichainMode'
import { getDefaultMultichainTheme, MultichainTheme } from './MultichainTheme'
import './MultichainWidget.css'
import { Router } from './Router'
import { getQueryParam } from './Utility'

const queryClient = new QueryClient()

interface Props {
    theme?: Partial<MultichainTheme>
    hooks?: Partial<MultichainHooks>
    settings?: Partial<MultichainLibrarySettings>
    intent?: Intent
    destination?: string
    dai?: number
    bzz?: number
    /**
     * Base URL of the Relay API proxy which attaches the Relay API key (absolute, or relative to the page origin).
     * Never point this to a URL containing an API key: everything here is visible in the browser.
     */
    relayApiUrl?: string
}

export function MultichainWidget({ theme, hooks, settings, intent, destination, dai, bzz, relayApiUrl }: Props) {
    const mergedTheme = Objects.deepMerge2(getDefaultMultichainTheme(), theme || {})
    const mergedHooks = Objects.deepMerge2(getDefaultHooks(), hooks || {})
    const library = new MultichainLibrary(settings)
    const queryParamDestination = getQueryParam('destination')
    const queryParamIntent = getQueryParam('intent').toLowerCase()
    const queryParamDai = getQueryParam('dai')
    const queryParamBzz = getQueryParam('bzz')
    const queryParamMode = getQueryParam('mode').toLowerCase()

    const resolvedDestination = destination ? destination : queryParamDestination ? queryParamDestination : ''
    const resolvedIntent: Intent = intent
        ? intent
        : queryParamIntent === 'initial-funding'
          ? 'initial-funding'
          : queryParamIntent === 'postage-batch'
            ? 'postage-batch'
            : 'arbitrary'
    const resolvedDai = dai ? dai : queryParamDai ? Number(queryParamDai) : 0.5
    const resolvedBzz = bzz ? bzz : queryParamBzz ? Number(queryParamBzz) : 10
    const resolvedMode: MultichainMode = queryParamMode === 'batch' ? 'batch' : 'funding'
    const resolvedRelayApiUrl = resolveRelayApiUrl(relayApiUrl || DEFAULT_RELAY_API_URL)

    return (
        <WagmiProvider config={config}>
            <QueryClientProvider client={queryClient}>
                <RainbowKitProvider theme={darkTheme()}>
                    <Router
                        theme={mergedTheme}
                        mode={resolvedMode}
                        hooks={mergedHooks}
                        library={library}
                        intent={resolvedIntent}
                        destination={resolvedDestination}
                        dai={resolvedDai}
                        bzz={resolvedBzz}
                        relayApiUrl={resolvedRelayApiUrl}
                    />
                </RainbowKitProvider>
            </QueryClientProvider>
        </WagmiProvider>
    )
}
