# Tests

Run from the repository root with Python 3.12.

- `python test_contract.py` runs 12 offline tests with mocked GenVM and model output. Cases cover roles, deposit amount, replay, timeouts, cancellation, immutable evidence, malformed grades and conservation. The malformed output test does not measure real model injection resistance.
- `python cases.py` validates and bundles four saved cases and 23 finalized action receipts. This is a consistency check, not independent chain authentication.
- With the local site running, install Playwright for Python and Microsoft Edge. Run `python test_ui.py` and `python test_wallet.py`. The wallet harness rejects the send request and restores a real previously finalized receipt. It sends no signed transaction.
- Live integration uses genlayer-py 0.19.0. Run `python integration.py` only in a separate copy without the four evidence JSON files or network.json. It uses temporary StudioNet accounts and consumes test fees. Run cases.py after all four logs pass. Keep the published evidence unchanged. An interrupted run can leave test tokens locked because private keys are not persisted.

The checked-in results come from successful StudioNet runs. Earlier rate-limited attempts are excluded. A finalized receipt and a matching readback were checked for each published case. Browser signing with a real extension is a separate manual check.
