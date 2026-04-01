/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_3Pp7D9m3S6` ON `invoice` (`vendor`)",
      "CREATE INDEX `idx_79y6tat08Q` ON `invoice` (`invoicedAt`)",
      "CREATE UNIQUE INDEX `idx_i21XFJyaT6` ON `invoice` (`invoiceNumber`)"
    ]
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_3Pp7D9m3S6` ON `invoice` (`vendor`)",
      "CREATE INDEX `idx_79y6tat08Q` ON `invoice` (`invoicedAt`)",
      "CREATE INDEX `idx_i21XFJyaT6` ON `invoice` (`invoiceNumber`)"
    ]
  }, collection)

  return app.save(collection)
})
