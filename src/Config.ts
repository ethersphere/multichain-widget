import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { convertViemChainToRelayChain } from '@relayprotocol/relay-sdk'
import { fallback, http } from 'viem'
import { arbitrum, base, gnosis, mainnet, optimism, polygon } from 'viem/chains'
import { Config } from 'wagmi'

// Preferred RPCs, shared by wagmi and the Relay SDK. Chains not listed use viem's default RPC.
// viem's default mainnet RPC (eth.merkle.io) rate-limits browser traffic heavily.
const preferredRpcUrls: Partial<Record<number, string>> = {
    [mainnet.id]: 'https://ethereum-rpc.publicnode.com',
    [polygon.id]: 'https://polygon.drpc.org',
    [gnosis.id]: 'https://xdai.fairdatasociety.org'
}

function transportFor(chainId: number) {
    const rpcUrl = preferredRpcUrls[chainId]
    return fallback(rpcUrl ? [http(rpcUrl), http()] : [http()])
}

export const config: Config = getDefaultConfig({
    appName: 'Multichain Library',
    projectId: '5119e426ef93d637395e119c5169ad79',
    chains: [mainnet, polygon, optimism, arbitrum, base, gnosis],
    ssr: false,
    transports: {
        [mainnet.id]: transportFor(mainnet.id),
        [polygon.id]: transportFor(polygon.id),
        [optimism.id]: transportFor(optimism.id),
        [arbitrum.id]: transportFor(arbitrum.id),
        [base.id]: transportFor(base.id),
        [gnosis.id]: transportFor(gnosis.id)
    }
})

// The Relay SDK polls transaction receipts through each chain's httpRpcUrl, which convertViemChainToRelayChain
// takes from viem's defaults. Point it to the same RPCs as wagmi instead.
export const configuredRelayChains = [mainnet, polygon, optimism, arbitrum, base, gnosis].map(chain => {
    const relayChain = convertViemChainToRelayChain(chain)
    const rpcUrl = preferredRpcUrls[chain.id]
    return rpcUrl ? { ...relayChain, httpRpcUrl: rpcUrl } : relayChain
})

console.log('Relay chains', configuredRelayChains)

// Relay API base URL used by the widget. /quote/v3 needs an API key, which must stay server-side,
// so this points to a proxy that attaches the key (https://github.com/Riki0923/multichain-proxy).
// Apps embedding the widget can pass their own proxy via the relayApiUrl prop.
export const DEFAULT_RELAY_API_URL = 'https://multichain-proxy.swarm-multichain.workers.dev'

// Hooks from relay-kit-hooks build URLs with `new URL(...)`, which needs an absolute base,
// so relative proxy paths such as '/relay-api' are resolved against the page origin.
export function resolveRelayApiUrl(relayApiUrl: string): string {
    return new URL(relayApiUrl, window.location.origin).href.replace(/\/+$/, '')
}
