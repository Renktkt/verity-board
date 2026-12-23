// Deploy VerityBoard with the agent wallet. Chain: studionet (default)
// or testnetClarke/testnetBradbury via CHAIN env once that wallet is funded.
const fs = require('fs');
const path = require('path');
const { createClient, createAccount, chains } = require('../../node_modules/genlayer-js');

(async () => {
  const chainName = process.env.CHAIN || 'studionet';
  const code = fs.readFileSync(path.join(__dirname, '..', 'contracts', 'verity_board.py'), 'utf8');
  const wallet = JSON.parse(fs.readFileSync('/home/hatch/workspace/genlayer/agent-wallet.json', 'utf8'));
  const account = createAccount(wallet.privateKey);
  const client = createClient({ chain: chains[chainName], account });
  console.log('CHAIN', chainName, chains[chainName].id);
  console.log('DEPLOYER', account.address);
  console.log('BALANCE', (await client.getBalance({ address: account.address })).toString());
  const schema = await client.getContractSchemaForCode(code);
  console.log('SCHEMA_METHODS', Object.keys(schema.methods || schema));
  const est = await client.estimateTransactionFees({});
  const hash = await client.deployContract({
    code, args: [],
    fees: { distribution: est.distribution, feeValue: est.feeValue },
  });
  console.log('DEPLOY_TX', hash);
  const receipt = await client.waitForTransactionReceipt({ hash, status: 'ACCEPTED', retries: 90, interval: 5000 });
  console.log('RECEIPT', JSON.stringify(receipt, (k, v) => typeof v === 'bigint' ? v.toString() : v).slice(0, 2000));
})().catch(e => { console.error('DEPLOY_ERROR', String(e).slice(0, 500)); process.exit(1); });
