/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_4087087450")

  // remove field
  collection.fields.removeById("relation1781477269")

  // add field
  collection.fields.addAt(4, new Field({
    "autogeneratePattern": "",
    "help": "",
    "hidden": false,
    "id": "text1781477269",
    "max": 0,
    "min": 0,
    "name": "invoiceNumber",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": false,
    "system": false,
    "type": "text"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_4087087450")

  // remove field
  collection.fields.removeById("text1781477269")

  // add field
  collection.fields.addAt(4, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_20342958",
    "help": "",
    "hidden": false,
    "id": "relation1781477269",
    "maxSelect": 999,
    "minSelect": 0,
    "name": "invoices",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
})
