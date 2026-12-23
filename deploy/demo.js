// End-to-end demo on Studionet: poster=agent wallet, checker=ephemeral funded wallet (/tmp/verity-checker.json).
const fs = require('fs');
const { createClient, createAccount, chains } = require('../../node_modules/genlayer-js');
const CONTRACT = process.env.CONTRACT || '0x8aAa70fB9610135B426eff25885a324e828602fb';

async function write(client, functionName, args, value = 0n) {
  const est = await client.estimateTransactionFeesForWrite({ address: CONTRACT, functionName, args, value });
  const hash = await client.writeContract({
    address: CONTRACT, functionName, args, value,
    fees: { distribution: est.distribution, feeValue: est.feeValue,
            ...(est.messageAllocations ? { messageAllocations: est.messageAllocations } : {}) },
  });
  console.log(functionName, 'TX', hash);
  const r = await client.waitForTransactionReceipt({ hash, status: 'ACCEPTED', retries: 90, interval: 5000 });
  console.log(functionName, 'STATUS', r.status, 'RESULT', r.result_name || r.tx_execution_result_name || '');
  return hash;
}

(async () => {
  const posterAcct = createAccount(JSON.parse(fs.readFileSync('/home/hatch/workspace/genlayer/agent-wallet.json', 'utf8')).privateKey);
  const checkerAcct = createAccount(JSON.parse(fs.readFileSync('/tmp/verity-checker.json', 'utf8')).privateKey);
  const poster = createClient({ chain: chains.studionet, account: posterAcct });
  const checker = createClient({ chain: chains.studionet, account: checkerAcct });
  console.log('POSTER', posterAcct.address, 'CHECKER', checkerAcct.address);
  console.log('CHECKER_BALANCE_BEFORE', (await checker.getBalance({ address: checkerAcct.address })).toString());
  const id = Number(await poster.readContract({ address: CONTRACT, functionName: 'get_count', args: [] }));
  await write(poster, 'create_bounty', [
    'GenLayer Intelligent Contracts can fetch web content and pass it to an LLM inside the contract.',
    'Saw this claimed in builder discussions; settle it with official GenLayer documentation evidence.',
    30,
  ], 1000000000000000000n);
  console.log('BOUNTY_ID', id);
  await write(checker, 'submit_check', [
    id,
    'SUPPORTED',
    'https://docs.genlayer.com/developers/intelligent-contracts/examples/snippets',
    'The official snippets page documents passing web content to an LLM from an Intelligent Contract, which directly supports the claim.',
  ]);
  await write(poster, 'resolve', [id]);
  const record = await poster.readContract({ address: CONTRACT, functionName: 'get_bounty', args: [id] });
  console.log('RECORD', JSON.stringify(record, (k, v) => typeof v === 'bigint' ? v.toString() : v));
  console.log('CHECKER_BALANCE_AFTER', (await checker.getBalance({ address: checkerAcct.address })).toString());
})().catch(e => { console.error('DEMO_ERROR', String(e).slice(0, 600)); process.exit(1); });
