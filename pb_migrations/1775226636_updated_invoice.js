/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_79y6tat08Q` ON `invoice` (`invoicedAt`)",
      "CREATE UNIQUE INDEX `idx_i21XFJyaT6` ON `invoice` (`invoiceNumber`)",
      "CREATE INDEX `idx_4xsbHwYTh9` ON `invoice` (`vendor_id`)",
      "CREATE INDEX `idx_HjZz8tofHH` ON `invoice` (`paidAt`)",
      "CREATE INDEX `idx_700IuUc1kn` ON `invoice` (`created`)"
    ]
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_79y6tat08Q` ON `invoice` (`invoicedAt`)",
      "CREATE UNIQUE INDEX `idx_i21XFJyaT6` ON `invoice` (`invoiceNumber`)"
    ]
  }, collection)

  return app.save(collection)
})
