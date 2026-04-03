/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_79y6tat08Q` ON `invoice` (`invoicedAt`)",
      "CREATE UNIQUE INDEX `idx_i21XFJyaT6` ON `invoice` (`invoiceNumber`)"
    ]
  }, collection)

  // remove field
  collection.fields.removeById("text4112659446")

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE INDEX `idx_3Pp7D9m3S6` ON `invoice` (`vendor`)",
      "CREATE INDEX `idx_79y6tat08Q` ON `invoice` (`invoicedAt`)",
      "CREATE UNIQUE INDEX `idx_i21XFJyaT6` ON `invoice` (`invoiceNumber`)"
    ]
  }, collection)

  // add field
  collection.fields.addAt(1, new Field({
    "autogeneratePattern": "",
    "hidden": false,
    "id": "text4112659446",
    "max": 0,
    "min": 0,
    "name": "vendor",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": true,
    "system": false,
    "type": "text"
  }))

  return app.save(collection)
})
