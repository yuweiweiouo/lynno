/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2544402599")

  // add field
  collection.fields.addAt(1, new Field({
    "hidden": false,
    "id": "select2363381545",
    "maxSelect": 1,
    "name": "type",
    "presentable": false,
    "required": true,
    "system": false,
    "type": "select",
    "values": [
      "支票",
      "匯款",
      "信用卡"
    ]
  }))

  // allow multiple non-cheque payments without a cheque number
  collection.indexes = collection.indexes.map((index) =>
    index.includes("idx_AQwFrtrHdu")
      ? "CREATE UNIQUE INDEX `idx_AQwFrtrHdu` ON `cheque` (`chequeNumber`) WHERE `chequeNumber` != ''"
      : index
  )

  app.save(collection)

  // migrate existing cheque records to type = '支票'
  app.db().newQuery("UPDATE cheque SET type = '支票' WHERE type = '' OR type IS NULL").execute()
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2544402599")

  // remove field
  collection.fields.removeById("select2363381545")

  // restore original unique index
  collection.indexes = collection.indexes.map((index) =>
    index.includes("idx_AQwFrtrHdu")
      ? "CREATE UNIQUE INDEX `idx_AQwFrtrHdu` ON `cheque` (`chequeNumber`)"
      : index
  )

  return app.save(collection)
})
