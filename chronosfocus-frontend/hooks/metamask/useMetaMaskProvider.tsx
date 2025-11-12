"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Eip1193Provider, ethers } from "ethers";
import { useEip6963 } from "./useEip6963";

// MetaMask provider hook with persistent connection support

interface ProviderConnectInfo {
  readonly chainId: string;
}

interface ProviderRpcError extends Error {
  message: string;
  code: number;
  data?: unknown;
}

type ConnectListenerFn = (connectInfo: ProviderConnectInfo) => void;
type DisconnectListenerFn = (error: ProviderRpcError) => void;
type ChainChangedListenerFn = (chainId: string) => void;
type AccountsChangedListenerFn = (accounts: string[]) => void;

type Eip1193EventMap = {
  connect: ConnectListenerFn;
  chainChanged: ChainChangedListenerFn;
  accountsChanged: AccountsChangedListenerFn;
  disconnect: DisconnectListenerFn;
};

type Eip1193EventFn = <E extends keyof Eip1193EventMap>(
  event: E,
  fn: Eip1193EventMap[E]
) => void;

interface Eip1193ProviderWithEvent extends ethers.Eip1193Provider {
  on?: Eip1193EventFn;
  off?: Eip1193EventFn;
  addListener?: Eip1193EventFn;
  removeListener?: Eip1193EventFn;
}

export interface UseMetaMaskState {
  provider: Eip1193Provider | undefined;
  chainId: number | undefined;
  accounts: string[] | undefined;
  isConnected: boolean;
  error: Error | undefined;
  connect: () => void;
}

function useMetaMaskInternal(): UseMetaMaskState {
  const { error: eip6963Error, providers } = useEip6963();
  const [_currentProvider, _setCurrentProvider] = useState<
    Eip1193ProviderWithEvent | undefined
  >(undefined);
  const [chainId, _setChainId] = useState<number | undefined>(undefined);
  const [accounts, _setAccounts] = useState<string[] | undefined>(undefined);

  const connectListenerRef = useRef<ConnectListenerFn | undefined>(undefined);
  const disconnectListenerRef = useRef<DisconnectListenerFn | undefined>(
    undefined
  );
  const chainChangedListenerRef = useRef<ChainChangedListenerFn | undefined>(
    undefined
  );
  const accountsChangedListenerRef = useRef<
    AccountsChangedListenerFn | undefined
  >(undefined);

  const metaMaskProviderRef = useRef<Eip1193ProviderWithEvent | undefined>(
    undefined
  );

  // Persistence keys
  const PERSISTENCE_KEYS = {
    lastConnectorId: "wallet.lastConnectorId",
    lastAccounts: "wallet.lastAccounts",
    lastChainId: "wallet.lastChainId",
    connected: "wallet.connected",
  };

  // Load persisted state on mount (silent recovery)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const lastConnectorId = localStorage.getItem(PERSISTENCE_KEYS.lastConnectorId);
    const lastAccounts = localStorage.getItem(PERSISTENCE_KEYS.lastAccounts);
    const lastChainId = localStorage.getItem(PERSISTENCE_KEYS.lastChainId);
    const connected = localStorage.getItem(PERSISTENCE_KEYS.connected) === "true";

    if (connected && lastConnectorId && lastAccounts && lastChainId) {
      // Find provider by connector ID
      const providerDetail = providers.find(
        (p) => p.info.uuid === lastConnectorId
      );
      if (providerDetail) {
        // Silent recovery using eth_accounts (not eth_requestAccounts)
        providerDetail.provider
          .request({ method: "eth_accounts" })
          .then((accountsArray) => {
            if (Array.isArray(accountsArray) && accountsArray.length > 0) {
              _setCurrentProvider(providerDetail.provider);
              _setChainId(Number.parseInt(lastChainId, 10));
              _setAccounts(accountsArray as string[]);
            }
          })
          .catch(() => {
            // Silent fail, user can manually connect
          });
      }
    }
  }, [providers]);

  const hasProvider = Boolean(_currentProvider);
  const hasAccounts = (accounts?.length ?? 0) > 0;
  const hasChain = typeof chainId === "number";

  const isConnected = hasProvider && hasAccounts && hasChain;

  const connect = useCallback(() => {
    if (!_currentProvider) {
      return;
    }

    if (accounts && accounts.length > 0) {
      return;
    }

    _currentProvider.request({ method: "eth_requestAccounts" });
  }, [_currentProvider, accounts]);

  // Persist state changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isConnected && _currentProvider && accounts && chainId) {
      // Find connector ID
      const providerDetail = providers.find(
        (p) => p.provider === _currentProvider
      );
      if (providerDetail) {
        localStorage.setItem(
          PERSISTENCE_KEYS.lastConnectorId,
          providerDetail.info.uuid
        );
      }
      localStorage.setItem(
        PERSISTENCE_KEYS.lastAccounts,
        JSON.stringify(accounts)
      );
      localStorage.setItem(
        PERSISTENCE_KEYS.lastChainId,
        chainId.toString()
      );
      localStorage.setItem(PERSISTENCE_KEYS.connected, "true");
    } else {
      localStorage.removeItem(PERSISTENCE_KEYS.lastConnectorId);
      localStorage.removeItem(PERSISTENCE_KEYS.lastAccounts);
      localStorage.removeItem(PERSISTENCE_KEYS.lastChainId);
      localStorage.setItem(PERSISTENCE_KEYS.connected, "false");
    }
  }, [isConnected, _currentProvider, accounts, chainId, providers]);

  useEffect(() => {
    let next: Eip1193ProviderWithEvent | undefined = undefined;
    for (let i = 0; i < providers.length; ++i) {
      if (providers[i].info.name.toLowerCase().includes("metamask")) {
        next = providers[i].provider;
        break;
      }
    }

    const prev = metaMaskProviderRef.current;
    if (prev === next) {
      return;
    }

    if (prev) {
      if (connectListenerRef.current) {
        prev.off?.("connect", connectListenerRef.current);
        prev.removeListener?.("connect", connectListenerRef.current);
        connectListenerRef.current = undefined;
      }

      if (disconnectListenerRef.current) {
        prev.off?.("disconnect", disconnectListenerRef.current);
        prev.removeListener?.("disconnect", disconnectListenerRef.current);
        disconnectListenerRef.current = undefined;
      }

      if (chainChangedListenerRef.current) {
        prev.off?.("chainChanged", chainChangedListenerRef.current);
        prev.removeListener?.("chainChanged", chainChangedListenerRef.current);
        chainChangedListenerRef.current = undefined;
      }

      if (accountsChangedListenerRef.current) {
        prev.off?.("accountsChanged", accountsChangedListenerRef.current);
        prev.removeListener?.(
          "accountsChanged",
          accountsChangedListenerRef.current
        );
        accountsChangedListenerRef.current = undefined;
      }
    }

    _setCurrentProvider(undefined);
    _setChainId(undefined);
    _setAccounts(undefined);

    metaMaskProviderRef.current = next;

    if (next) {
      const nextConnectListener: ConnectListenerFn = (connectInfo) => {
        if (next !== metaMaskProviderRef.current) return;
        _setCurrentProvider(next);
        _setChainId(Number.parseInt(connectInfo.chainId, 16));
      };
      connectListenerRef.current = nextConnectListener;

      const nextDisconnectListener: DisconnectListenerFn = () => {
        if (next !== metaMaskProviderRef.current) return;
        _setCurrentProvider(undefined);
        _setChainId(undefined);
        _setAccounts(undefined);
      };
      disconnectListenerRef.current = nextDisconnectListener;

      const nextChainChangedListener: ChainChangedListenerFn = (chainId) => {
        if (next !== metaMaskProviderRef.current) return;
        _setCurrentProvider(next);
        _setChainId(Number.parseInt(chainId, 16));
      };
      chainChangedListenerRef.current = nextChainChangedListener;

      const nextAccountsChangedListener: AccountsChangedListenerFn = (
        accounts
      ) => {
        if (next !== metaMaskProviderRef.current) return;
        _setCurrentProvider(next);
        _setAccounts(accounts);
      };
      accountsChangedListenerRef.current = nextAccountsChangedListener;

      if (next.on) {
        next.on("connect", nextConnectListener);
        next.on("disconnect", nextDisconnectListener);
        next.on("chainChanged", nextChainChangedListener);
        next.on("accountsChanged", nextAccountsChangedListener);
      } else {
        next.addListener?.("connect", nextConnectListener);
        next.addListener?.("disconnect", nextDisconnectListener);
        next.addListener?.("chainChanged", nextChainChangedListener);
        next.addListener?.("accountsChanged", nextAccountsChangedListener);
      }

      const updateChainId = async () => {
        if (next !== metaMaskProviderRef.current) return;

        try {
          const [chainIdHex, accountsArray] = await Promise.all([
            next.request({ method: "eth_chainId" }),
            next.request({ method: "eth_accounts" }),
          ]);

          _setCurrentProvider(next);
          _setChainId(Number.parseInt(chainIdHex as string, 16));
          _setAccounts(accountsArray as string[]);
        } catch {
          _setCurrentProvider(next);
          _setChainId(undefined);
          _setAccounts(undefined);
        }
      };

      updateChainId();
    }
  }, [providers]);

  return {
    provider: _currentProvider,
    chainId,
    accounts,
    isConnected,
    error: eip6963Error,
    connect,
  };
}

const MetaMaskContext = createContext<UseMetaMaskState | undefined>(undefined);

export const useMetaMask = (): UseMetaMaskState => {
  const context = useContext(MetaMaskContext);
  if (!context) {
    throw new Error("useMetaMask must be used within a MetaMaskProvider");
  }
  return context;
};

export const MetaMaskProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const state = useMetaMaskInternal();
  return (
    <MetaMaskContext.Provider value={state}>
      {children}
    </MetaMaskContext.Provider>
  );
};




