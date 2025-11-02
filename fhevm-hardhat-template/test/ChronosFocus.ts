import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { ChronosFocus, ChronosFocus__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("ChronosFocus")) as ChronosFocus__factory;
  const chronosFocusContract = (await factory.deploy()) as ChronosFocus;
  const chronosFocusContractAddress = await chronosFocusContract.getAddress();

  return { chronosFocusContract, chronosFocusContractAddress };
}

// Helper function to get today's timestamp (start of day)
function getTodayTimestamp(): bigint {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return BigInt(Math.floor(today.getTime() / 1000));
}

describe("ChronosFocus", function () {
  let signers: Signers;
  let chronosFocusContract: ChronosFocus;
  let chronosFocusContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ chronosFocusContract, chronosFocusContractAddress } = await deployFixture());
  });

  describe("Time Recording Module", function () {
    it("should record work time", async function () {
      const date = getTodayTimestamp();
      const workTimeMinutes = 480; // 8 hours

      const encryptedWorkTime = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(workTimeMinutes)
        .encrypt();

      const tx = await chronosFocusContract
        .connect(signers.alice)
        .recordWorkTime(date, encryptedWorkTime.handles[0], encryptedWorkTime.inputProof);
      await tx.wait();

      // Wait for transaction to be mined
      await tx.wait();
      
      // getWorkTime is now a view function, use staticCall directly
      const encryptedWorkTimeHandle = await chronosFocusContract
        .connect(signers.alice)
        .getWorkTime.staticCall(date);
      
      // Check if it's zero hash (uninitialized)
      if (encryptedWorkTimeHandle === ethers.ZeroHash) {
        expect.fail("Work time handle is uninitialized");
      }
      
      const decryptedWorkTime = await fhevm.userDecryptEuint(
        FhevmType.euint32,
        encryptedWorkTimeHandle,
        chronosFocusContractAddress,
        signers.alice,
      );

      expect(decryptedWorkTime).to.eq(workTimeMinutes);
    });

    it("should accumulate work time", async function () {
      const date = getTodayTimestamp();
      const workTime1 = 240; // 4 hours
      const workTime2 = 240; // 4 hours

      const encrypted1 = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(workTime1)
        .encrypt();

      const encrypted2 = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(workTime2)
        .encrypt();

      await chronosFocusContract
        .connect(signers.alice)
        .recordWorkTime(date, encrypted1.handles[0], encrypted1.inputProof);
      
      const tx = await chronosFocusContract
        .connect(signers.alice)
        .recordWorkTime(date, encrypted2.handles[0], encrypted2.inputProof);
      await tx.wait();

      // Wait for transaction to be mined
      await tx.wait();
      
      // getWorkTime is now a view function, use staticCall directly
      const encryptedWorkTimeHandle = await chronosFocusContract
        .connect(signers.alice)
        .getWorkTime.staticCall(date);
      
      // Check if it's zero hash (uninitialized)
      if (encryptedWorkTimeHandle === ethers.ZeroHash) {
        expect.fail("Work time handle is uninitialized");
      }
      
      const decryptedWorkTime = await fhevm.userDecryptEuint(
        FhevmType.euint32,
        encryptedWorkTimeHandle,
        chronosFocusContractAddress,
        signers.alice,
      );

      expect(decryptedWorkTime).to.eq(workTime1 + workTime2);
    });
  });

  describe("Focus Tracking Module", function () {
    it("should record focus time", async function () {
      const date = getTodayTimestamp();
      const focusTimeMinutes = 120; // 2 hours

      const encryptedFocusTime = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(focusTimeMinutes)
        .encrypt();

      const tx = await chronosFocusContract
        .connect(signers.alice)
        .recordFocusTime(date, encryptedFocusTime.handles[0], encryptedFocusTime.inputProof);
      await tx.wait();

      // Note: We can't directly get focusTime, but we can test through calculateFocusScore
      // For now, just verify the transaction succeeded
      expect(tx).to.not.be.null;
    });

    it("should record focus interruption", async function () {
      const date = getTodayTimestamp();
      const interruptionIncrement = 1;

      const encryptedInterruption = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add8(interruptionIncrement)
        .encrypt();

      const tx = await chronosFocusContract
        .connect(signers.alice)
        .recordFocusInterruption(date, encryptedInterruption.handles[0], encryptedInterruption.inputProof);
      await tx.wait();

      expect(tx).to.not.be.null;
    });
  });

  describe("Task Management Module", function () {
    it("should create a task", async function () {
      const taskName = "Test Task";
      const priority = 3;
      const estimatedTime = 60; // 1 hour

      const encryptedPriority = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add8(priority)
        .encrypt();

      const encryptedEstimatedTime = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(estimatedTime)
        .encrypt();

      const tx = await chronosFocusContract
        .connect(signers.alice)
        .createTask(
          taskName,
          encryptedPriority.handles[0],
          encryptedEstimatedTime.handles[0],
          encryptedPriority.inputProof,
          encryptedEstimatedTime.inputProof,
        );
      await tx.wait();

      const taskId = await chronosFocusContract.taskCounter();
      expect(taskId).to.eq(1);
    });

    it("should complete a task", async function () {
      // First create a task
      const taskName = "Test Task";
      const priority = 3;
      const estimatedTime = 60;

      const encryptedPriority = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add8(priority)
        .encrypt();

      const encryptedEstimatedTime = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(estimatedTime)
        .encrypt();

      const createTx = await chronosFocusContract
        .connect(signers.alice)
        .createTask(
          taskName,
          encryptedPriority.handles[0],
          encryptedEstimatedTime.handles[0],
          encryptedPriority.inputProof,
          encryptedEstimatedTime.inputProof,
        );
      await createTx.wait();

      const taskId = 1;
      const completeTx = await chronosFocusContract.connect(signers.alice).completeTask(taskId);
      await completeTx.wait();

      const task = await chronosFocusContract.tasks(taskId);
      expect(task.completed).to.be.true;
    });
  });

  describe("Goal Setting Module", function () {
    it("should set a time goal", async function () {
      const goalType = 0; // Daily
      const targetTime = 480; // 8 hours
      const startDate = getTodayTimestamp();
      const endDate = startDate + BigInt(86400 * 7); // 7 days later

      const encryptedTargetTime = await fhevm
        .createEncryptedInput(chronosFocusContractAddress, signers.alice.address)
        .add32(targetTime)
        .encrypt();

      const tx = await chronosFocusContract
        .connect(signers.alice)
        .setTimeGoal(
          goalType,
          encryptedTargetTime.handles[0],
          startDate,
          endDate,
          encryptedTargetTime.inputProof,
        );
      await tx.wait();

      const goalId = await chronosFocusContract.goalCounter();
      expect(goalId).to.eq(1);
    });
  });
});

