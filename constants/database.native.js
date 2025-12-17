// constants/database.native.js
import * as SQLite from "expo-sqlite";

let dbPromise = null;

const getDb = async () => {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync("nutrition.db");
  return dbPromise;
};

export const initDb = async () => {
  const db = await getDb();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS days (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS meals (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      day_id     INTEGER NOT NULL,
      name       TEXT    NOT NULL,
      protein100 REAL    NOT NULL,
      fat100     REAL    NOT NULL,
      carb100    REAL    NOT NULL,
      kcal100    REAL    NOT NULL,
      weight     REAL    NOT NULL,
      FOREIGN KEY (day_id) REFERENCES days(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      id             INTEGER PRIMARY KEY CHECK (id = 1),
      gender         TEXT,
      age            INTEGER,
      weight         REAL,
      height         REAL,
      goal           TEXT,
      daily_calories INTEGER
    );
  `);

  const safeAlter = async (sql) => {
    try {
      await db.execAsync(sql);
    } catch (e) {}
  };

  await safeAlter(`ALTER TABLE meals ADD COLUMN base_weight REAL;`);
  await safeAlter(`ALTER TABLE meals ADD COLUMN factor REAL;`);
  await safeAlter(`ALTER TABLE meals ADD COLUMN matched_name TEXT;`);

  await safeAlter(`ALTER TABLE settings ADD COLUMN protein_target REAL;`);
  await safeAlter(`ALTER TABLE settings ADD COLUMN fat_target REAL;`);
  await safeAlter(`ALTER TABLE settings ADD COLUMN carb_target REAL;`);
  await safeAlter(`ALTER TABLE settings ADD COLUMN height REAL;`);

  // ✅ ВАЖНО: бэкап-миграция для старых строк
  // если base_weight пустой — считаем что базовый вес = текущий вес
  // если factor пустой — ставим 1
  try {
    await db.execAsync(`
      UPDATE meals SET base_weight = weight
      WHERE base_weight IS NULL;

      UPDATE meals SET factor = 1
      WHERE factor IS NULL;
    `);
  } catch (e) {}
};

const getOrCreateDayId = async (dateStr) => {
  const db = await getDb();
  await db.runAsync("INSERT OR IGNORE INTO days (date) VALUES (?)", [dateStr]);

  const row = await db.getFirstAsync("SELECT id FROM days WHERE date = ?", [
    dateStr,
  ]);
  if (!row) throw new Error("Не удалось получить id дня");
  return row.id;
};

export const addMealForDate = async (dateStr, meal) => {
  const db = await getDb();
  const dayId = await getOrCreateDayId(dateStr);

  const {
    name,
    protein100,
    fat100,
    carb100,
    kcal100,
    weight,
    base_weight,
    factor,
    matched_name,
  } = meal;

  const w = Number(weight) || 0;
  const bw = Number(base_weight ?? w) || 0;
  const f = Number(factor ?? 1) || 1;

  await db.runAsync(
    `INSERT INTO meals
     (day_id, name, protein100, fat100, carb100, kcal100, weight, base_weight, factor, matched_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dayId,
      String(name ?? "").trim() || "Без названия",
      Number(protein100) || 0,
      Number(fat100) || 0,
      Number(carb100) || 0,
      Number(kcal100) || 0,
      w,
      bw,
      f,
      matched_name ?? null,
    ]
  );
};

export const deleteMealById = async (mealId) => {
  const db = await getDb();
  await db.runAsync(`DELETE FROM meals WHERE id = ?`, [mealId]);
};

export const updateMealFactor = async (mealId, newFactor) => {
  const db = await getDb();

  // ✅ Берём base_weight если есть, иначе используем weight (для старых записей)
  const row = await db.getFirstAsync(
    `SELECT COALESCE(base_weight, weight) AS bw FROM meals WHERE id = ?`,
    [mealId]
  );

  const baseW = Number(row?.bw) || 0;
  const f = Number(newFactor) || 1;
  const newWeight = Math.round(baseW * f);

  await db.runAsync(
    `UPDATE meals SET factor = ?, weight = ?, base_weight = COALESCE(base_weight, ?) WHERE id = ?`,
    [f, newWeight, baseW, mealId]
  );
};

export const getMealsByDate = async (dateStr) => {
  const db = await getDb();
  const rows = await db.getAllAsync(
    `SELECT m.*
     FROM meals m
     JOIN days d ON m.day_id = d.id
     WHERE d.date = ?
     ORDER BY m.id DESC`,
    [dateStr]
  );
  return rows ?? [];
};

export const getSummaryForDate = async (dateStr) => {
  const db = await getDb();

  const row = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(m.protein100 * m.weight / 100.0), 0) AS protein,
       COALESCE(SUM(m.fat100     * m.weight / 100.0), 0) AS fat,
       COALESCE(SUM(m.carb100    * m.weight / 100.0), 0) AS carb,
       COALESCE(SUM(m.kcal100    * m.weight / 100.0), 0) AS kcal
     FROM meals m
     JOIN days d ON m.day_id = d.id
     WHERE d.date = ?`,
    [dateStr]
  );

  return {
    protein: row?.protein ?? 0,
    fat: row?.fat ?? 0,
    carb: row?.carb ?? 0,
    kcal: row?.kcal ?? 0,
  };
};

export const getDailyCalories = async () => {
  const db = await getDb();
  const row = await db.getFirstAsync(
    "SELECT daily_calories FROM settings WHERE id = 1"
  );
  return row?.daily_calories ?? 2000;
};

export const getTargets = async () => {
  const db = await getDb();
  const row = await db.getFirstAsync(
    `SELECT daily_calories, protein_target, fat_target, carb_target
     FROM settings WHERE id = 1`
  );

  return {
    dailyCalories: row?.daily_calories ?? 2000,
    proteinTarget: row?.protein_target ?? 152,
    fatTarget: row?.fat_target ?? 70,
    carbTarget: row?.carb_target ?? 386,
  };
};

export const saveCalorieSettings = async ({
  gender,
  age,
  weight,
  height,
  goal,
  dailyCalories,
  proteinTarget,
  fatTarget,
  carbTarget,
}) => {
  const db = await getDb();

  await db.runAsync(
    `INSERT INTO settings (id, gender, age, weight, height, goal, daily_calories, protein_target, fat_target, carb_target)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       gender         = excluded.gender,
       age            = excluded.age,
       weight         = excluded.weight,
       height         = excluded.height,
       goal           = excluded.goal,
       daily_calories = excluded.daily_calories,
       protein_target = excluded.protein_target,
       fat_target     = excluded.fat_target,
       carb_target    = excluded.carb_target`,
    [
      gender ?? null,
      age ?? null,
      weight ?? null,
      height ?? null,
      goal ?? null,
      dailyCalories ?? 2000,
      proteinTarget ?? 152,
      fatTarget ?? 70,
      carbTarget ?? 386,
    ]
  );
};
