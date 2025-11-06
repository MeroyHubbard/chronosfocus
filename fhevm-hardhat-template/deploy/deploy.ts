import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

// Deployment script for ChronosFocus contract

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedChronosFocus = await deploy("ChronosFocus", {
    from: deployer,
    log: true,
  });

  console.log(`ChronosFocus contract: `, deployedChronosFocus.address);
};
export default func;
func.id = "deploy_chronosFocus"; // id required to prevent reexecution
func.tags = ["ChronosFocus"];
