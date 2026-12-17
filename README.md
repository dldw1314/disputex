# DisputeX Marketplace

[Open the StudioNet demo](https://dldw1314.github.io/disputex/) · [Legacy contract](https://explorer-studio.genlayer.com/address/0x729ddF86d7e7e412F340d6930fC729A3356f33b6) · [Legacy deployment](network.json)

## Public tasks

[Marketplace contract](market.py) · [Deployment](market-network.json) · [Explorer](https://explorer-studio.genlayer.com/address/0x46c9bc78280a2c9335759aaD60b6ed87ebD1eAF6)

Connect a StudioNet browser wallet. Choose a tweet or translation template and edit its public brief, reward, requirements and delivery window. Post a task locks the reward immediately. Any other wallet may claim first within seven days. Only the owner can cancel an unclaimed listing, even after expiry. Delivery time starts on claim. The marketplace reads paginated onchain listings. My tasks and My listings filter by connected wallet.

Submit public text only. No X posting or attachments required. The buyer has 48 hours to dispute before a timeout release can be requested. The seller has 48 hours to reply. Either party may then request consensus. Each passed requirement earns an equal share. See CONTRACT.md for unresolved outcomes. All settlements require a transaction.

Sample listings use disposable publishers with no manual review. Submit text, then return after 48 hours and trigger Claim reward. An expired unclaimed sample may remain locked. Do not send real assets or private data.

[Translation approval](market-translation.json) · [Tweet dispute](market-tweet.json) · [Cancellation](market-cancel.json)

Run python test_market.py for offline policy tests. Rebuild the site after updating its bundled market.json or network.json. The original invite-only deployment is retained for direct links only. New listings use the public contract.


## Quick start

Open Find tasks, choose a listing and connect your wallet. Claim the task, then submit your text in My tasks. Approval pays the worker. For unchallenged submissions, Claim reward becomes available after 48 hours. Publishers manage their work in My listings.

Serve locally with `python -m http.server 8793 --directory site/dist`. Run test_market_ui.py and test_wallet.py with Playwright and Chrome. See CONTRACT.md for settlement rules.

## Auto-check samples

Six public StudioNet exercises use [two](verified-network.json) [deployments](extras-network.json). X checks bind the claimed handle, post ID, post time and task code to a public post returned by X oEmbed. Only the listed tokens are checked. This is not cryptographic proof of account ownership or continuing publication. Do not claim if you do not want your wallet publicly linked to a handle. Unavailable or delayed embeds can prevent verification.

Translation exercises use reference strings, ignoring whitespace and common punctuation. They do not grade arbitrary paraphrases. A successful check settles the test reward at finality. Claims expire after 24 hours and can be taken over. Closed exercises do not reopen. Other marketplace tasks retain publisher approval and dispute rules.

Wallet restoration stores the chosen provider identifier and address locally and checks eth_accounts without requesting another connection. Disconnect clears the local preference. See pair-test.json for the separate two-wallet StudioNet workflow. test_verified.py uses mocked X text and transfers. test_session.py checks the initial six-open-task state with a mock wallet.
Additional categories (Copywriting, Summary, Editing and FAQ) use writing.py and writing-network.json. The UI uses w- links and maps them to the contract-native m- key. The same review and deadline rules apply. Publishing and claiming require a wallet. Browsing does not.
## Marketplace verification

[StudioNet acceptance report](ACCEPTANCE.md) · [Read-only verification](verify_acceptance.py)
