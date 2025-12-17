/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("_pb_users_auth_")

  // Allow API creation of users (for registration)
  collection.createRule = ""  // Empty string = anyone can create
  collection.listRule = "@request.auth.id != ''"  // Only authenticated users can list
  collection.viewRule = "@request.auth.id != ''"  // Only authenticated users can view
  collection.updateRule = "@request.auth.id = id"  // Users can only update themselves
  collection.deleteRule = null  // Only admins can delete

  // preferredName - what to call the user
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_preferredname",
    "name": "preferredName",
    "type": "text",
    "required": false,
    "unique": false,
    "options": {
      "min": null,
      "max": 50,
      "pattern": ""
    }
  }))

  // phone - E.164 format (not unique to allow empty values for admin)
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_phone",
    "name": "phone",
    "type": "text",
    "required": false,
    "unique": false,
    "options": {
      "min": null,
      "max": 20,
      "pattern": ""  // Remove pattern to allow empty
    }
  }))

  // phone_verified - has phone been verified via SMS
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_phone_verified",
    "name": "phone_verified",
    "type": "bool",
    "required": false,
    "options": {}
  }))

  // phone_verification_code - 6-digit code
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_phone_code",
    "name": "phone_verification_code",
    "type": "text",
    "required": false,
    "options": {
      "min": null,
      "max": 6,
      "pattern": ""
    }
  }))

  // phone_verification_expires - when code expires
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_phone_expires",
    "name": "phone_verification_expires",
    "type": "date",
    "required": false,
    "options": {
      "min": "",
      "max": ""
    }
  }))

  // phone_verification_attempts - rate limiting
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_phone_attempts",
    "name": "phone_verification_attempts",
    "type": "number",
    "required": false,
    "options": {
      "min": 0,
      "max": 10,
      "noDecimal": true
    }
  }))

  // onboarding_completed - has user finished setup
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_onboarding",
    "name": "onboarding_completed",
    "type": "bool",
    "required": false,
    "options": {}
  }))

  // lock_pin - 4-6 digit PIN for quick unlock (hashed)
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_lock_pin",
    "name": "lock_pin",
    "type": "text",
    "required": false,
    "options": {
      "min": null,
      "max": 128,
      "pattern": ""
    }
  }))

  // lock_pin_enabled - whether PIN unlock is enabled
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "field_lock_pin_enabled",
    "name": "lock_pin_enabled",
    "type": "bool",
    "required": false,
    "options": {}
  }))

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("_pb_users_auth_")

  collection.schema.removeField("field_preferredname")
  collection.schema.removeField("field_phone")
  collection.schema.removeField("field_phone_verified")
  collection.schema.removeField("field_phone_code")
  collection.schema.removeField("field_phone_expires")
  collection.schema.removeField("field_phone_attempts")
  collection.schema.removeField("field_onboarding")
  collection.schema.removeField("field_lock_pin")
  collection.schema.removeField("field_lock_pin_enabled")

  return dao.saveCollection(collection)
})
