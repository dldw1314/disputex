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
