/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // add field
  collection.fields.addAt(5, new Field({
    "hidden": false,
    "id": "date2840126091",
    "max": "",
    "min": "",
    "name": "paidAt",
    "presentable": false,
    "required": true,
    "system": false,
    "type": "date"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_20342958")

  // remove field
  collection.fields.removeById("date2840126091")

  return app.save(collection)
})
