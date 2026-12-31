const initSqlJs = require('sql.js')
const fs = require('fs')
const path = require('path')

const DB_PATH = process.env.SHADOW_VOICE_DB || path.join(__dirname, '..', 'data', 'shadow_voice.db')

let db = null

async function getDb() {
  if (db) return db

  const SQL = await initSqlJs()

  // Load existing DB or create new
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  initSchema()
  return db
}

function initSchema() {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    username   TEXT UNIQUE NOT NULL,
    email      TEXT UNIQUE NOT NULL,
    password   TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS dictation_records (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id   TEXT NOT NULL,
    data       TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS vocabulary (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word       TEXT NOT NULL,
    video_id   TEXT,
    video_title TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, word)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS video_progress (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id     TEXT NOT NULL,
    current_time REAL DEFAULT 0,
    duration     REAL DEFAULT 0,
    completed    INTEGER DEFAULT 0,
    updated_at   TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS practice_records (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id   TEXT NOT NULL,
    data       TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS conversation_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id TEXT NOT NULL,
    topics_json TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    started_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT,
    review_json TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS conversation_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES conversation_sessions(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    text TEXT NOT NULL,
    score REAL,
    issues_json TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS watch_history (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id   TEXT NOT NULL,
    watched_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS ai_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    model TEXT,
    result TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(video_id, prompt_version)
  )`)

  // 中译英对话：整组剧本（同一 user+video+difficulty 可有多版本，variant 递增）
  db.run(`CREATE TABLE IF NOT EXISTS dialogue_scripts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id    TEXT NOT NULL,
    difficulty  TEXT NOT NULL,
    variant     INTEGER NOT NULL DEFAULT 1,
    script_json TEXT NOT NULL,
    model       TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id, difficulty, variant)
  )`)

  // 中译英对话：每个剧本一份进度（cursor + 逐句答题记录 + 状态）
  db.run(`CREATE TABLE IF NOT EXISTS dialogue_progress (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    script_id    INTEGER NOT NULL UNIQUE REFERENCES dialogue_scripts(id) ON DELETE CASCADE,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cursor       INTEGER NOT NULL DEFAULT 0,
    answers_json TEXT NOT NULL DEFAULT '[]',
    status       TEXT NOT NULL DEFAULT 'active',
    created_at   TEXT DEFAULT (datetime('now')),
    updated_at   TEXT DEFAULT (datetime('now'))
  )`)

  // 文本练习：用户粘贴的英文文档（标题 + 原文 + 切句结果 + 中文翻译缓存）
  db.run(`CREATE TABLE IF NOT EXISTS text_docs (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title          TEXT NOT NULL,
    source_text    TEXT NOT NULL,
    sentences_json TEXT NOT NULL,
    truncated      INTEGER NOT NULL DEFAULT 0,
    model          TEXT,
    created_at     TEXT DEFAULT (datetime('now')),
    updated_at     TEXT DEFAULT (datetime('now'))
  )`)

  // 文本练习：每份文本一份进度（跟读游标 + 回译游标 + 逐句记录 + 状态）。
  // 注意：本库未开启 PRAGMA foreign_keys，CASCADE 不生效，删除文本时路由需显式删本表行。
  db.run(`CREATE TABLE IF NOT EXISTS text_progress (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    doc_id           INTEGER NOT NULL UNIQUE REFERENCES text_docs(id) ON DELETE CASCADE,
    user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shadow_cursor    INTEGER NOT NULL DEFAULT 0,
    translate_cursor INTEGER NOT NULL DEFAULT 0,
    shadow_json      TEXT NOT NULL DEFAULT '[]',
    answers_json     TEXT NOT NULL DEFAULT '[]',
    status           TEXT NOT NULL DEFAULT 'active',
    updated_at       TEXT DEFAULT (datetime('now'))
  )`)

  // 每日口语挑战：一套挑战的静态内容（同一 user+video 可有多套，variant 递增）
  db.run(`CREATE TABLE IF NOT EXISTS speaking_challenges (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id       TEXT NOT NULL,
    variant        INTEGER NOT NULL DEFAULT 1,
    challenge_json TEXT NOT NULL,
    model          TEXT,
    created_at     TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id, variant)
  )`)

  // 每日口语挑战：每套挑战一份进度（cursor 0-4 当前步，5 表示待/已出报告；steps_json 长度 5）
  db.run(`CREATE TABLE IF NOT EXISTS speaking_challenge_progress (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id INTEGER NOT NULL UNIQUE REFERENCES speaking_challenges(id) ON DELETE CASCADE,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cursor       INTEGER NOT NULL DEFAULT 0,
    status       TEXT NOT NULL DEFAULT 'active',
    steps_json   TEXT NOT NULL DEFAULT '[]',
    report_json  TEXT,
    updated_at   TEXT DEFAULT (datetime('now'))
  )`)

  // 语块掌握状态：按 user+video+语块 长期累积；used_steps 记录哪些训练步成功用过它
  // （去重，避免同一步重复提交把 uses_count 刷高）。uses_count = used_steps 长度。
  db.run(`CREATE TABLE IF NOT EXISTS chunk_mastery (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id    TEXT NOT NULL,
    chunk_key   TEXT NOT NULL,
    chunk_en    TEXT NOT NULL,
    chunk_cn    TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'introduced',
    uses_count  INTEGER NOT NULL DEFAULT 0,
    used_steps  TEXT NOT NULL DEFAULT '[]',
    last_score  INTEGER,
    updated_at  TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, video_id, chunk_key)
  )`)

  // 跟读评测原始样本（dry-run）：用于 30 天后标定发音诊断阈值。
  // 不存 audioUrl（阿里云录音 1 个月失效 + 语音存储合规），写入后保留 30 天。
  db.run(`CREATE TABLE IF NOT EXISTS shadow_eval_samples (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    video_id    TEXT,
    sub_index   INTEGER,
    ref_text    TEXT,
    accent      TEXT,
    eval_accent TEXT,
    overall     REAL,
    accuracy    REAL,
    integrity   REAL,
    params      TEXT,
    result      TEXT,
    diagnosis   TEXT,
    created_at  TEXT DEFAULT (datetime('now'))
  )`)
  db.run('CREATE INDEX IF NOT EXISTS idx_shadow_eval_created ON shadow_eval_samples(created_at)')

  // 旧库迁移：已有 conversation_sessions 表缺少 review_json 列（CREATE IF NOT EXISTS 不会补列）
  db.run(`CREATE TABLE IF NOT EXISTS text_drafts (
    user_id INTEGER PRIMARY KEY, draft_json TEXT NOT NULL
  )`)
  ensureColumn('text_docs', 'scene', 'TEXT')
  ensureColumn('text_progress', 'last_tab', 'TEXT')
  // 旧库迁移：已有 conversation_sessions 表缺少 review_json 列
  ensureColumn('conversation_sessions', 'review_json', 'TEXT')
  // 新增：场景档案列（视频 → AI Role Play）
  ensureColumn('conversation_sessions', 'scene_json', 'TEXT')

  // 生词本统一模型迁移：老 vocabulary 表只有 word/video_id/video_title，补齐新字段。
  // word 继续作为「去重规范化 key」（兼容旧 UNIQUE(user_id, word)），content 存展示原文。
  ensureColumn('vocabulary', 'content', 'TEXT')
  ensureColumn('vocabulary', 'translation', 'TEXT')
  ensureColumn('vocabulary', 'type', 'TEXT')
  ensureColumn('vocabulary', 'phonetic', 'TEXT')
  ensureColumn('vocabulary', 'sources', 'TEXT')
  ensureColumn('vocabulary', 'context_cn', 'TEXT')
  // 生词本用户笔记：不做回填，老数据为 NULL，读取时由 toEntry 兜底为空串。
  ensureColumn('vocabulary', 'note', 'TEXT')
  // 回填历史行（幂等）：content 缺省取 word，type 缺省按单词处理。
  // sources 无需回填，读取时由 video_id/video_title 兜底合成。
  db.run("UPDATE vocabulary SET content = word WHERE content IS NULL OR content = ''")
  db.run("UPDATE vocabulary SET type = 'word' WHERE type IS NULL OR type = ''")

  // 听练统计：与生词条目同生命周期（移除生词 → 统计一并删除）。
  ensureColumn('vocabulary', 'practice_count', 'INTEGER DEFAULT 0')
  ensureColumn('vocabulary', 'correct_count', 'INTEGER DEFAULT 0')
  ensureColumn('vocabulary', 'last_practiced_at', 'TEXT')
  // 回填历史行（幂等）。
  db.run('UPDATE vocabulary SET practice_count = 0 WHERE practice_count IS NULL')
  db.run('UPDATE vocabulary SET correct_count = 0 WHERE correct_count IS NULL')
}

// sql.js 没有 ALTER TABLE 幂等语法 —— 检查列是否存在，缺失才补
function ensureColumn(table, column, type) {
  try {
    const res = db.exec(`PRAGMA table_info(${table})`)
    const cols = (res[0]?.values || []).map(r => r[1])
    if (!cols.includes(column)) {
      db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
    }
  } catch (err) {
    console.error(`[db] 迁移 ${table}.${column} 失败:`, err.message)
  }
}

// sql.js doesn't auto-save — call this after writes
function saveDb() {
  if (!db) return
  // Ensure the data directory exists
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

// Helper: run a statement and return lastInsertRowid
function run(sql, params = []) {
  db.run(sql, params)
  const result = db.exec('SELECT last_insert_rowid() as id')
  const id = result[0]?.values[0]?.[0]
  saveDb()
  return { lastInsertRowid: id }
}

// Helper: get a single row
function get(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  if (stmt.step()) {
    const cols = stmt.getColumnNames()
    const vals = stmt.get()
    stmt.free()
    const row = {}
    cols.forEach((c, i) => { row[c] = vals[i] })
    return row
  }
  stmt.free()
  return undefined
}

// Helper: get all rows
function all(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const cols = stmt.getColumnNames()
  const rows = []
  while (stmt.step()) {
    const vals = stmt.get()
    const row = {}
    cols.forEach((c, i) => { row[c] = vals[i] })
    rows.push(row)
  }
  stmt.free()
  return rows
}

module.exports = { getDb, run, get, all, saveDb }
