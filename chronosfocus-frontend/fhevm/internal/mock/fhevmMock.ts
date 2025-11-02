//////////////////////////////////////////////////////////////////////////
//
// WARNING!!
// ALWAY USE DYNAMICALLY IMPORT THIS FILE TO AVOID INCLUDING THE ENTIRE 
// FHEVM MOCK LIB IN THE FINAL PRODUCTION BUNDLE!!
//
//////////////////////////////////////////////////////////////////////////

import { hexlify, JsonRpcProvider } from "ethers";
import { MockFhevmInstance } from "@fhevm/mock-utils";
import type {
  FhevmEncryptedInputBuilder,
  FhevmEncryptedInputResult,
  FhevmInstance,
} from "../../fhevmTypes";

export const fhevmMockCreateInstance = async (parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
  };
}): Promise<FhevmInstance> => {
  const provider = new JsonRpcProvider(parameters.rpcUrl);
  
  // v0.3.0: Query InputVerifier's EIP712 domain to get the correct verifyingContract address
  const inputVerifierContract = {
    address: parameters.metadata.InputVerifierAddress,
    abi: [
      "function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])",
    ],
  };
  
  let verifyingContractAddressInputVerification: `0x${string}` = "0x812b06e1CDCE800494b79fFE4f925A504a9A9810";
  let gatewayChainId = 55815;
  
  try {
    const signer = await provider.getSigner(0);
    const { Contract } = await import("ethers");
    const contract = new Contract(
      inputVerifierContract.address,
      inputVerifierContract.abi,
      signer
    );
    const domain = await contract.eip712Domain();
    verifyingContractAddressInputVerification = domain[4] as `0x${string}`; // index 4 is verifyingContract
    gatewayChainId = Number(domain[3]); // index 3 is chainId
  } catch (error) {
    console.warn(
      "[fhevmMockCreateInstance] Could not query InputVerifier EIP712 domain, using defaults:",
      error
    );
  }
  
  // v0.3.0: Add 4th parameter (properties) to MockFhevmInstance.create
  const mockInstance = await MockFhevmInstance.create(
    provider,
    provider,
    {
      aclContractAddress: parameters.metadata.ACLAddress,
      chainId: parameters.chainId,
      gatewayChainId,
      inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
      kmsContractAddress: parameters.metadata.KMSVerifierAddress,
      verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
      verifyingContractAddressInputVerification,
    },
    {
      // v0.3.0: Required 4th parameter
      inputVerifierProperties: {},
      kmsVerifierProperties: {},
    }
  );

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

  const adapter: FhevmInstance = {
    createEncryptedInput: (contractAddress, userAddress) =>
      wrapEncryptedInput(
        mockInstance.createEncryptedInput(contractAddress, userAddress)
      ),
    generateKeypair: () => mockInstance.generateKeypair(),
    createEIP712: (publicKey, contractAddresses, startTimestamp, durationDays) =>
      mockInstance.createEIP712(
        publicKey,
        contractAddresses,
        startTimestamp,
        durationDays,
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
      const result = await mockInstance.userDecrypt(
        adaptHandles(handles),
        privateKey,
        publicKey,
        signature,
        contractAddresses,
        userAddress,
        startTimestamp,
        durationDays,
      );
      return adaptDecryptionResult(result);
    },
    publicDecrypt: async (handles) => {
      const normalized = handles.map((handle) =>
        typeof handle === "string" ? handle : hexlify(handle)
      );
      const result = await mockInstance.publicDecrypt(normalized);
      // v0.3.0: publicDecrypt may return a different structure
      // Extract clearValues if present, otherwise use result directly
      const clearValues = (result as any).clearValues || result;
      return adaptDecryptionResult(clearValues as Record<string, bigint | boolean | string>);
    },
  };

  return adapter;
};

