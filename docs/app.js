import { createClient, chains } from "https://esm.sh/genlayer-js@2.2.0";

const CONTRACT = window.VERITY_CONTRACT;
const $ = (id) => document.getElementById(id);
$("addr").textContent = CONTRACT;
let account = null;

const readClient = () => createClient({ chain: chains.studionet });
const writeClient = () =>
  createClient({ chain: chains.studionet, account, provider: window.ethereum });
const log = (m) => { $("log").textContent = m; };

async function write(functionName, args, value = 0n) {
  if (!account) throw new Error("Connect wallet first");
  const client = writeClient();
  const est = await client.estimateTransactionFeesForWrite({
    address: CONTRACT, functionName, args, value });
  const hash = await client.writeContract({
    address: CONTRACT, functionName, args, value,
    fees: { distribution: est.distribution, feeValue: est.feeValue,
      ...(est.messageAllocations ? { messageAllocations: est.messageAllocations } : {}) } });
  log(`${functionName} tx ${hash} — waiting for acceptance…`);
  await client.waitForTransactionReceipt({ hash, status: "ACCEPTED", retries: 90, interval: 5000 });
  log(`${functionName} accepted: ${hash}`);
  await refresh();
}

async function refresh() {
  const client = readClient();
  const count = Number(await client.readContract({
    address: CONTRACT, functionName: "get_count", args: [] }));
  const cards = [];
  for (let i = count - 1; i >= 0; i--) {
    const b = await client.readContract({
      address: CONTRACT, functionName: "get_bounty", args: [i] });
    cards.push(`<div class="card"><span class="badge">#${i} ${b.status}</span>
      <h3></h3><p class="ctx"></p>
      <small>Bounty ${(Number(BigInt(b.amount)) / 1e18)} GEN · poster ${b.poster}</small>
      ${b.verdict ? `<p>Verdict: <b>${b.verdict}</b> · evidence ${b.evidence_url}</p>` : ""}
      ${b.reason ? `<p>Jury: ${b.reason}</p>` : ""}</div>`);
    // textContent assignment below avoids HTML injection from on-chain text
    setTimeout(() => {
      const el = document.querySelectorAll("#board .card")[count - 1 - i];
      if (el) { el.querySelector("h3").textContent = b.claim;
                el.querySelector(".ctx").textContent = b.context; }
    }, 0);
  }
  $("board").innerHTML = cards.join("") || "<p>No bounties yet.</p>";
}

$("connect").onclick = async () => {
  const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  account = accounts[0];
  $("who").textContent = `Connected: ${account}`;
};
$("create").onclick = () => write("create_bounty",
  [$("claim").value, $("context").value, Number($("days").value)],
  BigInt(Math.round(Number($("amount").value) * 1e18))).catch(e => log(String(e)));
$("check").onclick = () => write("submit_check",
  [Number($("bid").value), $("verdict").value, $("evidence").value, $("explanation").value])
  .catch(e => log(String(e)));
$("resolve").onclick = () => write("resolve", [Number($("bid").value)]).catch(e => log(String(e)));
$("refresh").onclick = () => refresh().catch(e => log(String(e)));
refresh().catch(e => log(String(e)));
