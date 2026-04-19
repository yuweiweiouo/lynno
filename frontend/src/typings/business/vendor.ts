export type VendorRecord = {
  id: string;
  name: string;
  isVip: boolean;
  created: string;
  updated?: string;
};

export type VendorPayload = {
  name: string;
  isVip: boolean;
};
