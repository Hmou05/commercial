export const BANK_FEES = {
  cheque: {
    deposit: 8.80,
    immediateCredit: 16.50,
    bankCheque: 27.50,
    certification: 33,
    return: 27.50,
    rejection: 27.50,
  },
  lcn: {
    unit: 55,
    booklet10: 22,
    booklet25: 33,
    booklet50: 55,
    booklet100: 110,
    stampDuty: 5,
  },
} as const
