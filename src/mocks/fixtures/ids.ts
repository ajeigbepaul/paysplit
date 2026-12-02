/**
 * Stable synthetic IDs shared across fixtures, so cross-references line up.
 * Synthetic until recorded from sandbox.
 */
export const ids = {
  user: "5d2f6b0e-8c1a-4e2b-9f3d-1a2b3c4d5e6f",
  walletEmergency: "0b6b2a52-6f0e-4b8e-9a51-2f1f7b0c9a11",
  walletVacation: "3c1d8e74-1a2b-4c3d-8e9f-0a1b2c3d4e22",
  beneficiaryMum: "7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c33",
  beneficiaryLandlord: "9f8e7d6c-5b4a-4c3d-9e2f-1a0b9c8d7e44",
  ruleEmergency: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c55",
  ruleVacation: "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d66",
  ruleMum: "c3d4e5f6-a7b8-4c9d-8e1f-2a3b4c5d6e77",
  splitRunLatest: "d4e5f6a7-b8c9-4d0e-9f2a-3b4c5d6e7f88",
  splitRunPrevious: "e5f6a7b8-c9d0-4e1f-8a3b-4c5d6e7f8a99",
  txSalary: "f6a7b8c9-d0e1-4f2a-9b4c-5d6e7f8a9b10",
  txWallet: "a7b8c9d0-e1f2-4a3b-8c5d-6e7f8a9b0c21",
  txBeneficiary: "b8c9d0e1-f2a3-4b4c-9d6e-7f8a9b0c1d32",
  txMoveBack: "c9d0e1f2-a3b4-4c5d-8e7f-8a9b0c1d2e43",
  notificationSalary: "d0e1f2a3-b4c5-4d6e-9f8a-9b0c1d2e3f54",
  notificationSplit: "e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a65",
} as const;
