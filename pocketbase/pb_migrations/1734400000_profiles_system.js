/// <reference path="../pb_data/types.d.ts" />

/**
 * AIOS Multi-Tenant System Migration
 * Creates profiles collection and system_config for multi-tenant OS
 */
migrate((db) => {
  const dao = new Dao(db)

  // ============================================
  // PROFILES COLLECTION
  // ============================================
  const profiles = new Collection({
    "id": "aios_profiles",
    "name": "profiles",
    "type": "base",
    "system": false,
    "schema": [
      {
        "system": false,
        "id": "field_user_id",
        "name": "user_id",
        "type": "relation",
        "required": true,
        "unique": true,
        "options": {
          "collectionId": "_pb_users_auth_",
          "cascadeDelete": true,
          "minSelect": null,
          "maxSelect": 1,
          "displayFields": ["email"]
        }
      },
      {
        "system": false,
        "id": "field_role",
        "name": "role",
        "type": "select",
        "required": true,
        "options": {
          "maxSelect": 1,
          "values": ["admin", "tenant"]
        }
      },
      {
        "system": false,
        "id": "field_drive_name",
        "name": "drive_name",
        "type": "text",
        "required": false,
        "options": {
          "min": null,
          "max": 50,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "field_home_path",
        "name": "home_path",
        "type": "text",
        "required": false,
        "options": {
          "min": null,
          "max": 500,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "field_storage_quota",
        "name": "storage_quota",
        "type": "number",
        "required": false,
        "options": {
          "min": 0,
          "max": null,
          "noDecimal": true
        }
      },
      {
        "system": false,
        "id": "field_storage_used",
        "name": "storage_used",
        "type": "number",
        "required": false,
        "options": {
          "min": 0,
          "max": null,
          "noDecimal": true
        }
      },
      {
        "system": false,
        "id": "field_is_first_profile",
        "name": "is_first_profile",
        "type": "bool",
        "required": false,
        "options": {}
      }
    ],
    "indexes": [],
    "listRule": "",
    "viewRule": "",
    "createRule": "",
    "updateRule": "",
    "deleteRule": null
  })

  dao.saveCollection(profiles)

  // ============================================
  // SYSTEM_CONFIG COLLECTION (Singleton)
  // ============================================
  const systemConfig = new Collection({
    "id": "aios_system_config",
    "name": "system_config",
    "type": "base",
    "system": false,
    "schema": [
      {
        "system": false,
        "id": "field_instance_name",
        "name": "instance_name",
        "type": "text",
        "required": true,
        "options": {
          "min": 1,
          "max": 100,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "field_admin_profile_id",
        "name": "admin_profile_id",
        "type": "relation",
        "required": true,
        "options": {
          "collectionId": "aios_profiles",
          "cascadeDelete": false,
          "minSelect": null,
          "maxSelect": 1,
          "displayFields": []
        }
      },
      {
        "system": false,
        "id": "field_version",
        "name": "version",
        "type": "text",
        "required": false,
        "options": {
          "min": null,
          "max": 20,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "field_initialized_at",
        "name": "initialized_at",
        "type": "date",
        "required": false,
        "options": {
          "min": "",
          "max": ""
        }
      }
    ],
    "indexes": [],
    "listRule": "",
    "viewRule": "",
    "createRule": "",
    "updateRule": "",
    "deleteRule": null
  })

  dao.saveCollection(systemConfig)

  console.log('[Migration] Created profiles and system_config collections')

}, (db) => {
  const dao = new Dao(db)

  // Rollback - delete collections
  try {
    const profiles = dao.findCollectionByNameOrId("profiles")
    dao.deleteCollection(profiles)
  } catch (e) {}

  try {
    const systemConfig = dao.findCollectionByNameOrId("system_config")
    dao.deleteCollection(systemConfig)
  } catch (e) {}
})
