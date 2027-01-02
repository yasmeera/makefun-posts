#!/usr/bin/env node
// Disposable EVM wallet helper. Private key stays in a chmod-600 file,
// never printed. Requires ethers v6 (npm install ethers@^6).
import { Wallet, JsonRpcProvider, Contract, formatEther } from "ethers";
import { readFileSync, writeFileSync, existsSync, chmodSync } from "node:fs";

const [cmd, keyFile, ...rest] = process.argv.slice(2);
if (!cmd || !keyFile) {
  console.error("usage: wallet.mjs create|address|sign|balance|call <keyFile> [args]");
  process.exit(1);
}

function load() {
  const key = readFileSync(keyFile, "utf8").trim();
  return new Wallet(key);
}

if (cmd === "create") {
  if (existsSync(keyFile)) {
    console.log(load().address); // already exists, do not overwrite
    process.exit(0);
  }
  const w = Wallet.createRandom();
  writeFileSync(keyFile, w.privateKey + "\n", { mode: 0o600 });
  chmodSync(keyFile, 0o600);
  console.log(w.address);
} else if (cmd === "address") {
  console.log(load().address);
} else if (cmd === "sign") {
  const message = readFileSync(rest[0], "utf8");
  console.log(await load().signMessage(message));
} else if (cmd === "balance") {
  const provider = new JsonRpcProvider(rest[0]);
  const bal = await provider.getBalance(load().address);
  console.log(formatEther(bal));
} else if (cmd === "call") {
  const [rpc, contractAddr, fn] = rest;
  const provider = new JsonRpcProvider(rpc);
  const signer = load().connect(provider);
  const contract = new Contract(contractAddr, [`function ${fn}`], signer);
  const name = fn.slice(0, fn.indexOf("("));
  const tx = await contract[name]();
  console.log("tx", tx.hash);
  const receipt = await tx.wait();
  console.log("status", receipt.status, "block", receipt.blockNumber);
} else {
  console.error("unknown command", cmd);
  process.exit(1);
}
