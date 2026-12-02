/**
 * Reference data.
 *
 * `categories` and `countries` are REAL public responses, recorded from the sandbox on
 * 2026-12-02 (`GET /api/v1/categories`, `GET /api/v1/kyc/countries`).
 * `banks` and `accentColors` are SYNTHETIC until recorded from the sandbox with a test account.
 */

export const categories = [
  { id: "1bfbd459-e6ff-4907-aaf2-5472b99cbd9d", name: "Emergency", slug: "emergency" },
  { id: "748e79a9-dddf-4f0d-9a5f-2883f6a25083", name: "Savings", slug: "savings" },
  { id: "6ea6508e-dc31-4b7a-8345-b09c5abd879d", name: "Vacation", slug: "vacation" },
  { id: "7e9b9911-ad5e-4551-8ce0-5353f6ba2881", name: "Investment", slug: "investment" },
  { id: "888e5909-2a20-4478-b0e5-cc5dfeb533de", name: "Rent & Housing", slug: "rent-housing" },
  { id: "d48629f3-7336-4e8d-bc15-f7de4c03c43d", name: "Food & Drinks", slug: "food-drinks" },
  { id: "dff210eb-a785-409c-acd2-a9bfe47db846", name: "Family Support", slug: "family-support" },
  { id: "237cded8-83bb-4b70-86d4-148313525cfd", name: "Tax & Compliance", slug: "tax-compliance" },
  { id: "d9990908-8aa7-4c2a-b3c9-49682493b222", name: "Education", slug: "education" },
  { id: "4028435a-c035-4513-85ee-8e25381a9d35", name: "Utilities", slug: "utilities" },
  { id: "3e88f12c-769a-48b5-a798-f34c282d4d71", name: "Other", slug: "other" },
];

export const countries = [
  {
    code: "NG",
    name: "Nigeria",
    dialCode: "+234",
    currency: "NGN",
    region: "nigeria",
    methods: ["bvn", "nin"],
  },
  {
    code: "GH",
    name: "Ghana",
    dialCode: "+233",
    currency: "GHS",
    region: "international",
    methods: ["passport", "drivers_license"],
  },
  {
    code: "KE",
    name: "Kenya",
    dialCode: "+254",
    currency: "KES",
    region: "international",
    methods: ["passport", "drivers_license"],
  },
  {
    code: "ZA",
    name: "South Africa",
    dialCode: "+27",
    currency: "ZAR",
    region: "international",
    methods: ["passport", "drivers_license"],
  },
  {
    code: "GB",
    name: "United Kingdom",
    dialCode: "+44",
    currency: "GBP",
    region: "international",
    methods: ["passport", "drivers_license"],
  },
  {
    code: "US",
    name: "United States",
    dialCode: "+1",
    currency: "USD",
    region: "international",
    methods: ["passport", "drivers_license"],
  },
];

/** Synthetic until recorded from sandbox. Sorted by name, as documented. */
export const banks = [
  { code: "044", name: "Access Bank" },
  { code: "023", name: "Citibank Nigeria" },
  { code: "050", name: "Ecobank Nigeria" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "214", name: "First City Monument Bank" },
  { code: "058", name: "Guaranty Trust Bank" },
  { code: "50211", name: "Kuda Bank" },
  { code: "999992", name: "OPay" },
  { code: "232", name: "Sterling Bank" },
  { code: "033", name: "United Bank For Africa" },
  { code: "057", name: "Zenith Bank" },
];

/** Synthetic until recorded from sandbox (the documented enum, as bare strings). */
export const accentColors = ["green", "orange", "purple", "blue", "red", "yellow", "teal", "pink"];
