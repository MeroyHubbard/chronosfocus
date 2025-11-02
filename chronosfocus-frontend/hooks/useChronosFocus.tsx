"use client";

import { useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import { useFhevm } from "@/fhevm/useFhevm";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { ChronosFocusABI } from "@/abi/ChronosFocusABI";
import { ChronosFocusAddresses } from "@/abi/ChronosFocusAddresses";
import type {
  FhevmEncryptedInputBuilder,
  FhevmEncryptedInputResult,
  FhevmEIP712Type,
} from "@/fhevm/fhevmTypes";

export function useChronosFocus() {
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: isConnected,
  });

  const [contractAddress, setContractAddress] = useState<string | undefined>();
  const [isDeployed, setIsDeployed] = useState<boolean | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [message, setMessage] = useState<string>("");

  // Get contract address
  useEffect(() => {
    if (!chainId) {
      setContractAddress(undefined);
      setIsDeployed(undefined);
      return;
    }

    const addressInfo = ChronosFocusAddresses[chainId.toString() as keyof typeof ChronosFocusAddresses];
    if (addressInfo && addressInfo.address !== "0x0000000000000000000000000000000000000000") {
      setContractAddress(addressInfo.address);
      setIsDeployed(true);
    } else {
      setContractAddress(undefined);
      setIsDeployed(false);
    }
  }, [chainId]);

  // Get contract instance
  const getContract = useCallback(() => {
    if (!contractAddress || !ethersReadonlyProvider) return undefined;
    return new ethers.Contract(
      contractAddress,
      ChronosFocusABI.abi,
      ethersReadonlyProvider
    );
  }, [contractAddress, ethersReadonlyProvider]);

  // Get contract instance with signer
  const getContractWithSigner = useCallback(() => {
    if (!contractAddress || !ethersSigner) return undefined;
    return new ethers.Contract(
      contractAddress,
      ChronosFocusABI.abi,
      ethersSigner
    );
  }, [contractAddress, ethersSigner]);

  const encryptInput = useCallback(
    async (
      fill: (builder: FhevmEncryptedInputBuilder) => void
    ): Promise<FhevmEncryptedInputResult> => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        throw new Error("FHEVM instance or contract not available");
      }
      const builder = fhevmInstance.createEncryptedInput(
        contractAddress,
        ethersSigner.address
      );
      fill(builder);
      return builder.encrypt();
    },
    [fhevmInstance, contractAddress, ethersSigner]
  );

  const sanitizeEip712Types = useCallback(
    (
      types: Record<string, Array<{ name: string; type: string }>>,
      primaryType?: string
    ): Record<string, Array<{ name: string; type: string }>> => {
      const resolvedPrimaryType = primaryType ??
        Object.keys(types).find((key) => key !== "EIP712Domain") ??
        "UserDecryptRequest";

      const queue: string[] = [resolvedPrimaryType];
      const visited = new Set<string>();
      const sanitized: Record<string, Array<{ name: string; type: string }>> = {};

      while (queue.length > 0) {
        const typeName = queue.pop();
        if (!typeName || visited.has(typeName)) continue;
        const fields = types[typeName];
        if (!fields) continue;

        sanitized[typeName] = fields;
        visited.add(typeName);

        for (const field of fields) {
          const arraylessType = field.type.replace(/\[\]$/, "");
          if (types[arraylessType] && !visited.has(arraylessType)) {
            queue.push(arraylessType);
          }
        }
      }

      return sanitized;
    },
    []
  );

  type StoredDecryptSignature = {
    publicKey: string;
    privateKey: string;
    signature: `0x${string}`;
    contractAddresses: string[];
    userAddress: string;
    startTimestamp: string;
    durationDays: string;
  };

  const createDecryptionPermission = useCallback(
    async (): Promise<StoredDecryptSignature> => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        throw new Error("FHEVM instance or contract not available");
      }

      const signerAddress =
        (ethersSigner as unknown as { address?: string }).address ??
        (await ethersSigner.getAddress());
      const normalizedSigner = ethers.getAddress(signerAddress);
      const normalizedContractAddress = ethers.getAddress(contractAddress);
      const nowSeconds = Math.floor(Date.now() / 1000);

      // Always generate a new signature for each decryption (no caching)
      const keypair = fhevmInstance.generateKeypair();
      const startTimestamp = nowSeconds.toString();
      const durationDays = "30"; // 30 days validity
      const contractAddresses = [normalizedContractAddress];

      const eip712: FhevmEIP712Type = fhevmInstance.createEIP712(
        keypair.publicKey,
        contractAddresses,
        startTimestamp,
        durationDays
      );

      const sanitizedTypes = sanitizeEip712Types(
        eip712.types,
        eip712.primaryType
      );

      const signature = (await ethersSigner.signTypedData(
        eip712.domain,
        sanitizedTypes,
        eip712.message
      )) as `0x${string}`;

      const permission: StoredDecryptSignature = {
        publicKey: keypair.publicKey,
        privateKey: keypair.privateKey,
        signature,
        contractAddresses,
        userAddress: normalizedSigner,
        startTimestamp,
        durationDays,
      };

      return permission;
    },
    [
      contractAddress,
      ethersSigner,
      fhevmInstance,
    ]
  );

  const decryptHandle = useCallback(
    async (handle: `0x${string}`): Promise<number> => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        throw new Error("FHEVM instance or contract not available");
      }

      const permission = await createDecryptionPermission();
      const normalizedContractAddress = ethers.getAddress(contractAddress);

      const result = await fhevmInstance.userDecrypt(
        [{ handle, contractAddress: normalizedContractAddress }],
        permission.privateKey,
        permission.publicKey,
        permission.signature,
        permission.contractAddresses,
        permission.userAddress,
        permission.startTimestamp,
        permission.durationDays
      );

      const [, rawValue] = Object.entries(result)[0] ?? [];
      if (rawValue === undefined) {
        throw new Error("Empty decrypted result");
      }

      if (typeof rawValue === "bigint") {
        return Number(rawValue);
      }
      if (typeof rawValue === "number") {
        return rawValue;
      }
      if (typeof rawValue === "string") {
        return Number(BigInt(rawValue));
      }

      throw new Error("Unsupported decrypted value type");
    },
    [
      contractAddress,
      ethersSigner,
      fhevmInstance,
      createDecryptionPermission,
    ]
  );

  // Record work time
  const recordWorkTime = useCallback(
    async (date: bigint, workTimeMinutes: number) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting work time...");

        const encrypted = await encryptInput((builder) =>
          builder.add32(workTimeMinutes)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        setMessage("Recording work time on-chain...");
        const tx = await contract.recordWorkTime(
          date,
          encrypted.handles[0],
          encrypted.inputProof
        );
        await tx.wait();

        setMessage("Work time recorded successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Get and decrypt work time
  const getWorkTime = useCallback(
    async (date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.getWorkTime.staticCall(date);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract, decryptHandle]
  );

  // Record focus time
  const recordFocusTime = useCallback(
    async (date: bigint, focusTimeMinutes: number) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting focus time...");

        const encrypted = await encryptInput((builder) =>
          builder.add32(focusTimeMinutes)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        setMessage("Recording focus time on-chain...");
        const tx = await contract.recordFocusTime(
          date,
          encrypted.handles[0],
          encrypted.inputProof
        );
        await tx.wait();

        setMessage("Focus time recorded successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Get and decrypt focus time
  const getFocusTime = useCallback(
    async (date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const focusRecord = await contract.focusRecords.staticCall(date);
        if (!focusRecord || focusRecord.focusTime === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof focusRecord.focusTime === "string" 
          ? focusRecord.focusTime 
          : ethers.hexlify(focusRecord.focusTime);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Record focus interruption(s)
  const recordFocusInterruption = useCallback(
    async (date: bigint, count = 1) => {
      if (!contractAddress || !ethersSigner) {
        setMessage("Contract not available");
        return;
      }

      const normalizedCount = Math.trunc(count);
      if (Number.isNaN(normalizedCount) || normalizedCount <= 0) {
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Recording interruption on-chain...");

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        const encrypted = await encryptInput((builder) =>
          builder.add8(normalizedCount)
        );

        const tx = await contract.recordFocusInterruption(
          date,
          encrypted.handles[0],
          encrypted.inputProof
        );
        await tx.wait();

        setMessage("Interruption recorded successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [contractAddress, ethersSigner, getContractWithSigner, encryptInput]
  );

  // Calculate focus score
  const calculateFocusScore = useCallback(
    async (date: bigint) => {
      if (!contractAddress || !ethersSigner) {
        setMessage("Contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Calculating focus score...");

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        const tx = await contract.calculateFocusScore(date);
        await tx.wait();

        setMessage("Focus score calculated successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [contractAddress, ethersSigner, getContractWithSigner]
  );

  // Get focus score
  const getFocusScore = useCallback(
    async (date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const focusRecord = await contract.focusRecords.staticCall(date);
        if (!focusRecord || focusRecord.focusScore === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof focusRecord.focusScore === "string" 
          ? focusRecord.focusScore 
          : ethers.hexlify(focusRecord.focusScore);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Create task
  const createTask = useCallback(
    async (name: string, priority: number, estimatedTimeMinutes: number) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return undefined;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting task data...");

        const encryptedPriority = await encryptInput((builder) =>
          builder.add8(priority)
        );
        const encryptedTime = await encryptInput((builder) =>
          builder.add32(estimatedTimeMinutes)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return undefined;
        }

        setMessage("Creating task on-chain...");
        const tx = await contract.createTask(
          name,
          encryptedPriority.handles[0],
          encryptedTime.handles[0],
          encryptedPriority.inputProof,
          encryptedTime.inputProof
        );
        const receipt = await tx.wait();

        // Get task ID from event
        const taskCreatedEvent = receipt.logs.find(
          (log: any) => {
            try {
              const parsed = contract.interface.parseLog(log);
              return parsed && parsed.name === "TaskCreated";
            } catch {
              return false;
            }
          }
        );

        let taskId: bigint | undefined;
        if (taskCreatedEvent) {
          const parsed = contract.interface.parseLog(taskCreatedEvent);
          taskId = parsed?.args[0];
        }

        setMessage("Task created successfully!");
        return taskId ? Number(taskId) : undefined;
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Complete task
  const completeTask = useCallback(
    async (taskId: number) => {
      if (!contractAddress || !ethersSigner) {
        setMessage("Contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Completing task...");

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        const tx = await contract.completeTask(taskId);
        await tx.wait();

        setMessage("Task completed successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [contractAddress, ethersSigner, getContractWithSigner]
  );

  // Get task counter
  const getTaskCounter = useCallback(
    async (): Promise<number> => {
      if (!getContract()) {
        return 0;
      }

      try {
        const contract = getContract();
        if (!contract) return 0;

        const counter = await contract.taskCounter.staticCall();
        return Number(counter);
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        return 0;
      }
    },
    [getContract]
  );

  // Get task
  const getTask = useCallback(
    async (taskId: number) => {
      if (!getContract()) {
        return undefined;
      }

      try {
        const contract = getContract();
        if (!contract) return undefined;

        const task = await contract.tasks.staticCall(taskId);
        return {
          name: task.name,
          priority: task.priority,
          estimatedTime: task.estimatedTime,
          actualTime: task.actualTime,
          completed: task.completed,
        };
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      }
    },
    [getContract]
  );

  // Get completed tasks count
  const getCompletedTasksCount = useCallback(
    async (): Promise<number> => {
      const counter = await getTaskCounter();
      if (counter === 0) return 0;

      let completed = 0;
      for (let i = 1; i <= counter; i++) {
        const task = await getTask(i);
        if (task?.completed) {
          completed++;
        }
      }
      return completed;
    },
    [getTaskCounter, getTask]
  );

  // Calculate efficiency score
  const calculateEfficiencyScore = useCallback(
    async (date: bigint) => {
      if (!contractAddress || !ethersSigner) {
        setMessage("Contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Calculating efficiency score...");

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        const timeTx = await contract.calculateTimeUtilization(date);
        await timeTx.wait();

        const taskTx = await contract.calculateTaskCompletionRate(date);
        await taskTx.wait();

        const focusTx = await contract.calculateFocusScore(date);
        await focusTx.wait();

        const efficiencyTx = await contract.calculateEfficiencyScore(date);
        await efficiencyTx.wait();

        setMessage("Efficiency score calculated successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [contractAddress, ethersSigner, getContractWithSigner]
  );

  // Get efficiency score
  const getEfficiencyScore = useCallback(
    async (date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const efficiencyRecord = await contract.efficiencyRecords.staticCall(date);
        if (!efficiencyRecord || efficiencyRecord.efficiencyScore === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof efficiencyRecord.efficiencyScore === "string" 
          ? efficiencyRecord.efficiencyScore 
          : ethers.hexlify(efficiencyRecord.efficiencyScore);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Set time goal
  const setTimeGoal = useCallback(
    async (goalType: number, targetTimeMinutes: number, startDate: bigint, endDate: bigint) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return undefined;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting goal data...");

        const encrypted = await encryptInput((builder) =>
          builder.add32(targetTimeMinutes)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return undefined;
        }

        setMessage("Setting goal on-chain...");
        const tx = await contract.setTimeGoal(
          goalType,
          encrypted.handles[0],
          startDate,
          endDate,
          encrypted.inputProof
        );
        const receipt = await tx.wait();

        // Get goal ID from event
        const goalSetEvent = receipt.logs.find(
          (log: any) => {
            try {
              const parsed = contract.interface.parseLog(log);
              return parsed && parsed.name === "GoalSet";
            } catch {
              return false;
            }
          }
        );

        let goalId: bigint | undefined;
        if (goalSetEvent) {
          const parsed = contract.interface.parseLog(goalSetEvent);
          goalId = parsed?.args[0];
        }

        setMessage("Goal set successfully!");
        return goalId ? Number(goalId) : undefined;
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Record break time
  const recordBreakTime = useCallback(
    async (date: bigint, breakTimeMinutes: number) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting break time...");

        const encrypted = await encryptInput((builder) =>
          builder.add32(breakTimeMinutes)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        setMessage("Recording break time on-chain...");
        const tx = await contract.recordBreakTime(
          date,
          encrypted.handles[0],
          encrypted.inputProof
        );
        await tx.wait();

        setMessage("Break time recorded successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Record task time
  const recordTaskTime = useCallback(
    async (taskId: number, date: bigint, taskTimeMinutes: number) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting task time...");

        const encrypted = await encryptInput((builder) =>
          builder.add32(taskTimeMinutes)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return;
        }

        setMessage("Recording task time on-chain...");
        const tx = await contract.recordTaskTime(
          taskId,
          date,
          encrypted.handles[0],
          encrypted.inputProof
        );
        await tx.wait();

        setMessage("Task time recorded successfully!");
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Get break time
  const getBreakTime = useCallback(
    async (date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.getBreakTime.staticCall(date);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Get task time
  const getTaskTime = useCallback(
    async (date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.getTaskTime.staticCall(date);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Set task goal
  const setTaskGoal = useCallback(
    async (goalType: number, targetTasks: number, startDate: bigint, endDate: bigint) => {
      if (!fhevmInstance || !contractAddress || !ethersSigner) {
        setMessage("FHEVM instance or contract not available");
        return undefined;
      }

      try {
        setIsRefreshing(true);
        setMessage("Encrypting goal data...");

        const encrypted = await encryptInput((builder) =>
          builder.add8(targetTasks)
        );

        const contract = getContractWithSigner();
        if (!contract) {
          setMessage("Contract not available");
          return undefined;
        }

        setMessage("Setting task goal on-chain...");
        const tx = await contract.setTaskGoal(
          goalType,
          encrypted.handles[0],
          startDate,
          endDate,
          encrypted.inputProof
        );
        const receipt = await tx.wait();

        // Get goal ID from event
        const goalSetEvent = receipt.logs.find(
          (log: any) => {
            try {
              const parsed = contract.interface.parseLog(log);
              return parsed && parsed.name === "GoalSet";
            } catch {
              return false;
            }
          }
        );

        let goalId: bigint | undefined;
        if (goalSetEvent) {
          const parsed = contract.interface.parseLog(goalSetEvent);
          goalId = parsed?.args[0];
        }

        setMessage("Task goal set successfully!");
        return goalId ? Number(goalId) : undefined;
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsRefreshing(false);
      }
    },
    [fhevmInstance, contractAddress, ethersSigner, getContractWithSigner]
  );

  // Check goal completion
  const checkGoalCompletion = useCallback(
    async (goalId: number, date: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.checkGoalCompletion.staticCall(goalId, date);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Get average daily work time
  const getAverageDailyWorkTime = useCallback(
    async (startDate: bigint, endDate: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.getAverageDailyWorkTime.staticCall(startDate, endDate);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Get average focus time
  const getAverageFocusTime = useCallback(
    async (startDate: bigint, endDate: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.getAverageFocusTime.staticCall(startDate, endDate);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Get average efficiency score
  const getAverageEfficiencyScore = useCallback(
    async (startDate: bigint, endDate: bigint): Promise<number | undefined> => {
      if (!fhevmInstance || !contractAddress || !getContract()) {
        return undefined;
      }

      try {
        setIsDecrypting(true);
        const contract = getContract();
        if (!contract) return undefined;

        const handle = await contract.getAverageEfficiencyScore.staticCall(startDate, endDate);
        if (!handle || handle === ethers.ZeroHash) {
          return 0;
        }

        const handleString = typeof handle === "string" ? handle : ethers.hexlify(handle);
        const decrypted = await decryptHandle(handleString as `0x${string}`);
        return Number(decrypted);
      } catch (error) {
        setMessage(`Error decrypting: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      } finally {
        setIsDecrypting(false);
      }
    },
    [fhevmInstance, contractAddress, getContract]
  );

  // Get goal counter
  const getGoalCounter = useCallback(
    async (): Promise<number> => {
      if (!getContract()) {
        return 0;
      }

      try {
        const contract = getContract();
        if (!contract) return 0;

        const counter = await contract.goalCounter.staticCall();
        return Number(counter);
      } catch (error) {
        setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        return 0;
      }
    },
    [getContract]
  );

  // Decryption helpers will be defined above the data accessors

  return {
    contractAddress,
    isDeployed,
    isRefreshing,
    isDecrypting,
    message,
    // Time recording
    recordWorkTime,
    getWorkTime,
    recordBreakTime,
    getBreakTime,
    recordTaskTime,
    getTaskTime,
    // Focus tracking
    recordFocusTime,
    getFocusTime,
    recordFocusInterruption,
    calculateFocusScore,
    getFocusScore,
    getAverageFocusTime,
    // Task management
    createTask,
    completeTask,
    getTaskCounter,
    getTask,
    getCompletedTasksCount,
    // Efficiency
    calculateEfficiencyScore,
    getEfficiencyScore,
    getAverageEfficiencyScore,
    getAverageDailyWorkTime,
    // Goals
    setTimeGoal,
    setTaskGoal,
    checkGoalCompletion,
    getGoalCounter,
    canRecord: Boolean(
      fhevmInstance && contractAddress && ethersSigner && isConnected
    ),
    canGet: Boolean(fhevmInstance && contractAddress && getContract()),
  };
}
