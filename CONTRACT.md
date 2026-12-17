# Marketplace

market.py uses publish(nonce, category, title, brief, criteria, days) with the reward as transaction value. Category must be Tweet or Translation. A public key starts with m- followed by the original key format. listings(0) returns the newest 20 summaries and a next cursor (zero ends pagination). act(key, "take", "") claims an open task. A publisher can only cancel before claim. The brief and category are included in the arbitration input. Delivery and later stages follow the original rules below.

# Legacy contract rules

GenVM v0.4. Read get_deal(key) for a JSON string or an empty string. The key combines the lowercase buyer address, a hyphen and a unique 32-character lowercase hex nonce. All writes are public.

- create(nonce, seller, amount, title, criteria, days) freezes the offer. Amount is 10^14 through 10^18 base units. The seller must differ from the buyer. Requirements are distinct, equal weight and 3–240 characters each.
- act(key, action, text) checks the sender and current stage. Use empty text for actions without evidence. Seller acceptance and buyer funding must occur within seven days of creation. Either party can cancel before funding.
- fund(key) is payable by the buyer only, for exactly the agreed amount. The delivery window starts then and lasts 1–30 days.
- deliver starts 48 hours for buyer review. dispute starts 48 hours for seller reply. A seller may refund, and a buyer may approve a delivered order, including during disputes.
- resolve uses strict equality on the complete string of P/F/U grades. A strict consensus failure does not imply a valid decision. If a valid string contains only passes and failures, the seller gets floor(amount × passes / count). The buyer receives the remainder. A U or malformed output produces Unclear.
- timeout refunds overdue undelivered work, pays a seller after unchallenged review, or splits an Unclear case equally after seven days. fallback allows equal division if a dispute remains unresolved seven days beyond the reply deadline. Either party must submit the relevant transaction. There is no automatic scheduler.

Transfers apply at finalization. The four examples have receipt-linked timelines. Other timelines are reconstructed from current state. The UI's exact-word checks are local observations for matching requirement formats. The contract records grades, not narrative reasoning.
