# StudioNet acceptance report

Seven cases, 35 distinct finalized transactions. 32 executions succeeded. Three deliberately incorrect translations failed execution as expected. Consensus acceptance alone does not establish execution success.

| Case | Path | Worker award in test GEN |
|---|---|---:|
| [Copywriting](acceptance-final/Copywriting.json) | Approval | 0.01 |
| [Editing](acceptance-final/Editing.json) | Approval | 0.01 |
| [Summary](acceptance-final/Summary.json) | Consensus PF | 0.005 |
| [FAQ](acceptance-final/FAQ.json) | Consensus PF | 0.005 |
| [Translation A](acceptance-final/Auto.json) | Reject, retry, pay | 0.01 |
| [Translation B](acceptance-final/y-3.json) | Reject, retry, pay | 0.1 |
| [Translation C](acceptance-final/y-4.json) | Reject, retry, pay | 0.1 |

Run `python verify_acceptance.py` to inspect saved logs. Install genlayer-py==0.19.0 and run `python verify_acceptance.py --live` to read all seven final contract states without signing. Both checks passed. The live option checks get_deal, not historical balances. Use the transaction hashes to inspect individual receipts.

Writing cases use the [live contract](writing-network.json). Separate wallets signed each side. The two partial deliveries missed one of two requirements. Validators agreed on PF and the contract assigned 0.005 test GEN to each party.

Translation tests used isolated copies of verified.py and extras.py to preserve public tasks. The contract remained funded after wrong answers. Correct submissions released the reward. The worker paid the final test fee, so the net increase was below the gross award. Balance snapshots bracket settlement only.

[Runner A](acceptance.py) and [Runner B](acceptance_extra.py) initiate StudioNet writes for missing test files using disposable accounts. Use a separate clean copy for new runs. Never use real assets.

Live X publication-to-payout and an elapsed 48-hour claim are not covered.
