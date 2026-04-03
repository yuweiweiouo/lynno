import { defineStore } from "pinia";

import { listVendors as listVendorRecords } from "@/api/modules/vendor";
import type { VendorRecord } from "@/typings/business/vendor";

const pendingRequests = new Map<string, Promise<VendorRecord[]>>();

export const useVendorStore = defineStore("vendor", {
  state: () => ({
    recordsBySort: {} as Record<string, VendorRecord[]>,
    loadingBySort: {} as Record<string, boolean>
  }),
  actions: {
    async fetchVendors(sort = "name", force = false) {
      const cachedRecords = this.recordsBySort[sort];

      if (!force && cachedRecords) {
        return cachedRecords;
      }

      if (!force) {
        const pendingRequest = pendingRequests.get(sort);

        if (pendingRequest) {
          return pendingRequest;
        }
      }

      this.loadingBySort[sort] = true;

      const request = listVendorRecords(sort)
        .then(records => {
          this.recordsBySort[sort] = records;
          return records;
        })
        .finally(() => {
          this.loadingBySort[sort] = false;
          pendingRequests.delete(sort);
        });

      pendingRequests.set(sort, request);

      return request;
    },
    invalidateVendors(sort?: string) {
      if (sort) {
        delete this.recordsBySort[sort];
        delete this.loadingBySort[sort];
        pendingRequests.delete(sort);
        return;
      }

      this.recordsBySort = {};
      this.loadingBySort = {};
      pendingRequests.clear();
    }
  }
});
