import type { Eip1193Provider } from "ethers";

export interface FhevmEncryptedInputResult {
  handles: `0x${string}`[];
  inputProof: `0x${string}`;
}

export interface FhevmEncryptedInputBuilder {
  add8: (value: number | bigint) => FhevmEncryptedInputBuilder;
  add32: (value: number | bigint) => FhevmEncryptedInputBuilder;
  encrypt: () => Promise<FhevmEncryptedInputResult>;
}

export interface FhevmDecryptionResult {
  [handle: `0x${string}`]: bigint | boolean | string;
}

export interface FhevmEIP712Type {
  domain: Record<string, unknown>;
  primaryType: string;
  types: Record<string, Array<{ name: string; type: string }>>;
  message: Record<string, unknown>;
}

export interface FhevmInstance {
  createEncryptedInput: (
    contractAddress: string,
    userAddress: string
  ) => FhevmEncryptedInputBuilder;
  generateKeypair: () => { publicKey: string; privateKey: string };
  createEIP712: (
    publicKey: string,
    contractAddresses: string[],
    startTimestamp: string | number,
    durationDays: string | number
  ) => FhevmEIP712Type;
  userDecrypt: (
    handles: { handle: `0x${string}`; contractAddress: string }[],
    privateKey: string,
    publicKey: string,
    signature: `0x${string}`,
    contractAddresses: string[],
    userAddress: string,
    startTimestamp: string | number,
    durationDays: string | number
  ) => Promise<FhevmDecryptionResult>;
  publicDecrypt?: (
    handles: (Uint8Array | `0x${string}`)[]
  ) => Promise<FhevmDecryptionResult>;
}

export interface FhevmInitSDKOptions {
  chainId: number;
  rpcUrl?: string;
}

export type FhevmInitSDKType = (options?: FhevmInitSDKOptions) => Promise<boolean>;
export type FhevmLoadSDKType = () => Promise<boolean>;

export interface FhevmRelayerSDK {
  initSDK: FhevmInitSDKType;
  loadSDK: () => Promise<void>;
  createInstance: (config: unknown) => Promise<any>;
  ZamaEthereumConfig: Record<string, any>;
  SepoliaConfig?: Record<string, any>; // For backward compatibility
  __initialized__?: boolean;
}

export interface FhevmWindowType {
  relayerSDK?: FhevmRelayerSDK;
}

export interface FhevmInstanceConfig {
  provider: Eip1193Provider | string;
  chainId: number;
  rpcUrl?: string;
}

declare global {
  interface Window {
    relayerSDK?: FhevmRelayerSDK;
  }
}
