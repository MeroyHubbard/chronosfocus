"use client";

import { hexlify, type Eip1193Provider, JsonRpcProvider } from "ethers";

// Core FHEVM integration layer for encrypted operations
import type {
  FhevmEncryptedInputBuilder,
  FhevmEncryptedInputResult,
  FhevmInstance,
  FhevmInitSDKOptions,
  FhevmInitSDKType,
  FhevmLoadSDKType,
  FhevmWindowType,
} from "../fhevmTypes";
import { isFhevmWindowType, RelayerSDKLoader } from "./RelayerSDKLoader";

export class FhevmReactError extends Error {
  code: string;
  constructor(code: string, message?: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
    this.name = "FhevmReactError";
  }
}

function throwFhevmError(
  code: string,
  message?: string,
  cause?: unknown
): never {
  throw new FhevmReactError(code, message, cause ? { cause } : undefined);
}

const isFhevmInitialized = (): boolean => {
  if (typeof window === "undefined") return false;
  if (!isFhevmWindowType(window, console.log)) {
    return false;
  }
  return window.relayerSDK?.__initialized__ === true;
};

const fhevmLoadSDK: FhevmLoadSDKType = async () => {
  const loader = new RelayerSDKLoader({ trace: console.log });
  await loader.load();
  return true;
};

const fhevmInitSDK: FhevmInitSDKType = async (
  options?: FhevmInitSDKOptions
) => {
  if (typeof window === "undefined") {
    throw new Error("window is not available");
  }
  if (!isFhevmWindowType(window, console.log)) {
    throw new Error("window.relayerSDK is not available");
  }
  const result = await window.relayerSDK!.initSDK(options);
  window.relayerSDK!.__initialized__ = result;
  if (!result) {
    throw new Error("window.relayerSDK.initSDK failed.");
  }
  return true;
};

export class FhevmAbortError extends Error {
  constructor(message = "FHEVM operation was cancelled") {
    super(message);
    this.name = "FhevmAbortError";
  }
}

type FhevmRelayerStatusType =
  | "sdk-loading"
  | "sdk-loaded"
  | "sdk-initializing"
  | "sdk-initialized"
  | "creating";

async function getChainId(
  providerOrUrl: Eip1193Provider | string
): Promise<number> {
  if (typeof providerOrUrl === "string") {
    const provider = new JsonRpcProvider(providerOrUrl);
    return Number((await provider.getNetwork()).chainId);
  }
  const chainId = await providerOrUrl.request({ method: "eth_chainId" });
  return Number.parseInt(chainId as string, 16);
}

async function getWeb3Client(rpcUrl: string) {
  const rpc = new JsonRpcProvider(rpcUrl);
  try {
    const version = await rpc.send("web3_clientVersion", []);
    return version;
  } catch (e) {
    throwFhevmError(
      "WEB3_CLIENTVERSION_ERROR",
      `The URL ${rpcUrl} is not a Web3 node or is not reachable. Please check the endpoint.`,
      e
    );
  } finally {
    rpc.destroy();
  }
}

async function getFHEVMRelayerMetadata(rpcUrl: string) {
  const rpc = new JsonRpcProvider(rpcUrl);
  try {
    const metadata = await rpc.send("fhevm_relayer_metadata", []);
    return metadata;
  } catch (e) {
    throwFhevmError(
      "FHEVM_RELAYER_METADATA_ERROR",
      `The URL ${rpcUrl} is not a FHEVM Hardhat node or is not reachable.`,
      e
    );
  } finally {
    rpc.destroy();
  }
}

async function tryFetchFHEVMHardhatNodeRelayerMetadata(rpcUrl: string): Promise<
  | {
      ACLAddress: `0x${string}`;
      InputVerifierAddress: `0x${string}`;
      KMSVerifierAddress: `0x${string}`;
    }
  | undefined
> {
  const version = await getWeb3Client(rpcUrl);
  if (
    typeof version !== "string" ||
    !version.toLowerCase().includes("hardhat")
  ) {
    return undefined;
  }
  try {
    const metadata = await getFHEVMRelayerMetadata(rpcUrl);
    if (!metadata || typeof metadata !== "object") {
      return undefined;
    }
    if (
      !(
        "ACLAddress" in metadata &&
        typeof metadata.ACLAddress === "string" &&
        metadata.ACLAddress.startsWith("0x")
      )
    ) {
      return undefined;
    }
    if (
      !(
        "InputVerifierAddress" in metadata &&
        typeof metadata.InputVerifierAddress === "string" &&
        metadata.InputVerifierAddress.startsWith("0x")
      )
    ) {
      return undefined;
    }
    if (
      !(
        "KMSVerifierAddress" in metadata &&
        typeof metadata.KMSVerifierAddress === "string" &&
        metadata.KMSVerifierAddress.startsWith("0x")
      )
    ) {
      return undefined;
    }
    return metadata as {
      ACLAddress: `0x${string}`;
      InputVerifierAddress: `0x${string}`;
      KMSVerifierAddress: `0x${string}`;
    };
  } catch {
    return undefined;
  }
}

type MockResolveResult = { isMock: true; chainId: number; rpcUrl: string };
type GenericResolveResult = { isMock: false; chainId: number; rpcUrl?: string };
type ResolveResult = MockResolveResult | GenericResolveResult;

async function resolve(
  providerOrUrl: Eip1193Provider | string,
  mockChains?: Record<number, string>
): Promise<ResolveResult> {
  const chainId = await getChainId(providerOrUrl);
  let rpcUrl = typeof providerOrUrl === "string" ? providerOrUrl : undefined;

  const _mockChains: Record<number, string> = {
    31337: "http://localhost:8545",
    ...(mockChains ?? {}),
  };

  if (Object.hasOwn(_mockChains, chainId)) {
    if (!rpcUrl) {
      rpcUrl = _mockChains[chainId];
    }
    return { isMock: true, chainId, rpcUrl };
  }

  return { isMock: false, chainId, rpcUrl };
}

export const createFhevmInstance = async (parameters: {
  provider: Eip1193Provider | string;
  mockChains?: Record<number, string>;
  signal: AbortSignal;
  onStatusChange?: (status: FhevmRelayerStatusType) => void;
}): Promise<FhevmInstance> => {
  const { provider: providerOrUrl, mockChains, signal } = parameters;

  const throwIfAborted = () => {
    if (signal.aborted) throw new FhevmAbortError();
  };

  const notify = (status: FhevmRelayerStatusType) => {
    if (parameters.onStatusChange) parameters.onStatusChange(status);
  };

  const { isMock, rpcUrl, chainId } = await resolve(providerOrUrl, mockChains);

  if (isMock) {
    throwIfAborted();
    const fhevmRelayerMetadata =
      await tryFetchFHEVMHardhatNodeRelayerMetadata(rpcUrl);

    if (fhevmRelayerMetadata) {
      notify("creating");
      throwIfAborted();

      const fhevmMock = await import("./mock/fhevmMock");
      const mockInstance = await fhevmMock.fhevmMockCreateInstance({
        rpcUrl,
        chainId,
        metadata: fhevmRelayerMetadata,
      });

      return mockInstance;
    }
  }

  throwIfAborted();
  notify("sdk-loading");

  if (!isFhevmInitialized()) {
    await fhevmLoadSDK();
  }

  throwIfAborted();
  notify("sdk-loaded");

  if (!isFhevmInitialized()) {
    await fhevmInitSDK({
      chainId,
      rpcUrl,
    });
  }

  throwIfAborted();
  notify("sdk-initialized");

  if (typeof window === "undefined") {
    throw new Error("window is not available");
  }

  if (!isFhevmWindowType(window, console.log)) {
    throw new Error("window.relayerSDK is not available");
  }

  const relayerSDK = window.relayerSDK!;

  notify("creating");

  // v0.9: Use ZamaEthereumConfig (with fallback to SepoliaConfig for compatibility)
  const config = relayerSDK.ZamaEthereumConfig || relayerSDK.SepoliaConfig;
  if (!config) {
    throw new Error("Neither ZamaEthereumConfig nor SepoliaConfig found in relayerSDK");
  }
  
  const rawInstance = await relayerSDK.createInstance({
    ...config,
    network: providerOrUrl,
  });

  const wrapEncryptedInput = (builder: any): FhevmEncryptedInputBuilder => {
    const wrapped: FhevmEncryptedInputBuilder = {
      add8: (value: number | bigint) => {
        builder.add8(value);
        return wrapped;
      },
      add32: (value: number | bigint) => {
        builder.add32(value);
        return wrapped;
      },
      encrypt: async (): Promise<FhevmEncryptedInputResult> => {
        const encrypted = await builder.encrypt();
        const handles = encrypted.handles.map((handle: Uint8Array | string) =>
          typeof handle === "string"
            ? (handle as `0x${string}`)
            : (hexlify(handle) as `0x${string}`)
        );
        const inputProof = hexlify(encrypted.inputProof) as `0x${string}`;
        return { handles, inputProof };
      },
    };
    return wrapped;
  };

  const adaptHandles = (
    handles: { handle: `0x${string}`; contractAddress: string }[]
  ) =>
    handles.map((item) => ({
      handle: item.handle,
      contractAddress: item.contractAddress,
    }));

  const adaptDecryptionResult = (
    result: Record<string, bigint | boolean | string>
  ) => {
    const entries = Object.entries(result).map(([key, value]) => {
      const normalizedKey = key.startsWith("0x")
        ? (key as `0x${string}`)
        : (hexlify(key as unknown as Uint8Array) as `0x${string}`);
      return [normalizedKey, value];
    });
    return Object.fromEntries(entries);
  };

  const instance: FhevmInstance = {
    createEncryptedInput: (contractAddress, userAddress) =>
      wrapEncryptedInput(
        rawInstance.createEncryptedInput(contractAddress, userAddress)
      ),
    generateKeypair: () => rawInstance.generateKeypair(),
    createEIP712: (publicKey, contractAddresses, startTimestamp, durationDays) =>
      rawInstance.createEIP712(
        publicKey,
        contractAddresses,
        startTimestamp,
        durationDays
      ),
    userDecrypt: async (
      handles,
      privateKey,
      publicKey,
      signature,
      contractAddresses,
      userAddress,
      startTimestamp,
      durationDays
    ) => {
      const result = await rawInstance.userDecrypt(
        adaptHandles(handles),
        privateKey,
        publicKey,
        signature,
        contractAddresses,
        userAddress,
        startTimestamp,
        durationDays
      );
      return adaptDecryptionResult(result);
    },
    publicDecrypt: rawInstance.publicDecrypt
      ? async (handles) => {
          const normalized = handles.map((handle) =>
            typeof handle === "string" ? handle : hexlify(handle)
          );
          const result = await rawInstance.publicDecrypt(normalized);
          return adaptDecryptionResult(result);
        }
      : undefined,
  };

  return instance;
};

