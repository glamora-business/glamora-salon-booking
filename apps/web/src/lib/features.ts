/**
 * Selling gift cards stays off until the founders have confirmed the RBI and accounting questions raised on
 * issue #15 (a card usable at several salons can count as a prepaid payment instrument). Redeeming a code that
 * already exists always works. Turn sales on with GIFT_CARDS_ENABLED=true.
 */
export const giftCardSalesEnabled = () => process.env.GIFT_CARDS_ENABLED === "true";
