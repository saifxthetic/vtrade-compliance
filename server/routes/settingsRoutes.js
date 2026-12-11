const express = require("express");
const router = express.Router();
const db = require("../database/db");

// Create the settings table if it does not already exist.
db.exec(`
  CREATE TABLE IF NOT EXISTS system_settings (
    setting_key TEXT PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

const DEFAULT_SETTINGS = {
  dashboard_refresh_seconds: "10",
  default_report_range: "30",
  audit_page_size: "50",
  notifications_enabled: "true",
};

const ALLOWED_VALUES = {
  dashboard_refresh_seconds: ["5", "10", "30", "60"],
  default_report_range: ["7", "30", "90", "365"],
  audit_page_size: ["25", "50", "100"],
  notifications_enabled: ["true", "false"],
};

// Insert defaults without overwriting existing settings.
const insertDefault = db.prepare(`
  INSERT OR IGNORE INTO system_settings (
    setting_key,
    setting_value,
    updated_at
  )
  VALUES (?, ?, ?)
`);

const seedDefaults = db.transaction(() => {
  const now = new Date().toISOString();

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    insertDefault.run(key, value, now);
  }
});

seedDefaults();

function getSettings() {
  const rows = db.prepare(`
    SELECT setting_key, setting_value, updated_at
    FROM system_settings
  `).all();

  const settings = { ...DEFAULT_SETTINGS };
  let updatedAt = null;

  for (const row of rows) {
    settings[row.setting_key] = row.setting_value;

    if (!updatedAt || row.updated_at > updatedAt) {
      updatedAt = row.updated_at;
    }
  }

  return {
    dashboard_refresh_seconds: Number(settings.dashboard_refresh_seconds),
    default_report_range: Number(settings.default_report_range),
    audit_page_size: Number(settings.audit_page_size),
    notifications_enabled: settings.notifications_enabled === "true",
    updated_at: updatedAt,
  };
}

// GET /api/settings
router.get("/", (req, res) => {
  try {
    res.json(getSettings());
  } catch (error) {
    console.error("Settings retrieval error:", error);

    res.status(500).json({
      message: "Failed to retrieve settings.",
      error: error.message,
    });
  }
});

// PATCH /api/settings
router.patch("/", (req, res) => {
  try {
    const updates = req.body;

    if (
      !updates ||
      typeof updates !== "object" ||
      Array.isArray(updates) ||
      Object.keys(updates).length === 0
    ) {
      return res.status(400).json({
        message: "Provide at least one setting to update.",
      });
    }

    const unknownKeys = Object.keys(updates).filter(
      (key) => !Object.hasOwn(ALLOWED_VALUES, key)
    );

    if (unknownKeys.length > 0) {
      return res.status(400).json({
        message: "One or more setting keys are not supported.",
        invalid_keys: unknownKeys,
      });
    }

    const normalized = {};

    for (const [key, value] of Object.entries(updates)) {
      const stringValue = String(value);

      if (!ALLOWED_VALUES[key].includes(stringValue)) {
        return res.status(400).json({
          message: `Invalid value for ${key}.`,
          allowed_values: ALLOWED_VALUES[key],
        });
      }

      normalized[key] = stringValue;
    }

    const previous = getSettings();
    const now = new Date().toISOString();

    const updateSetting = db.prepare(`
      INSERT INTO system_settings (
        setting_key,
        setting_value,
        updated_at
      )
      VALUES (?, ?, ?)
      ON CONFLICT(setting_key)
      DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = excluded.updated_at
    `);

    const saveChanges = db.transaction(() => {
      for (const [key, value] of Object.entries(normalized)) {
        updateSetting.run(key, value, now);
      }

      db.prepare(`
        INSERT INTO audit_logs (
          action,
          entity_type,
          entity_id,
          details,
          created_at
        )
        VALUES (?, ?, ?, ?, ?)
      `).run(
        "SYSTEM_SETTINGS_UPDATED",
        "SYSTEM",
        "APPLICATION_SETTINGS",
        JSON.stringify({
          previous_values: Object.fromEntries(
            Object.keys(normalized).map((key) => [key, previous[key]])
          ),
          new_values: normalized,
        }),
        now
      );
    });

    saveChanges();

    res.json({
      message: "Settings updated successfully.",
      settings: getSettings(),
    });
  } catch (error) {
    console.error("Settings update error:", error);

    res.status(500).json({
      message: "Failed to update settings.",
      error: error.message,
    });
  }
});

module.exports = router;