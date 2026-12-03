// The preview never sends emails: the buyer sees the gift card on screen instead.
module.exports = { isConfigured: () => false, sendVoucher: async () => ({ sent: false }) };
