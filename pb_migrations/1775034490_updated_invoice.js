/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // add field
  collection.fields.addAt(5, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_3258011320",
    "hidden": false,
    "id": "relation4127452787",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "vendor_id",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // remove field
  collection.fields.removeById("relation4127452787")

  return app.save(collection)
})
